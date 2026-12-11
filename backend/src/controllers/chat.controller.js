// Request handlers for /api/chat: conversation list, thread, send and
// mark-read for the 1-to-1 professional/athlete chat. Authorisation is the
// pairing rule in MessageModel.arePaired (an active athlete_professionals row);
// an athlete can talk to each of their professionals. Anything outside a valid
// pair is a 403.
import { MessageModel } from '../models/message.model.js';
import { query } from '../config/db.js';

const MAX_BODY = 1000;

// Resolves the other side of a thread for the caller, or null if not allowed.
// Trainers pass the athlete id; athletes pass one of their professionals' ids
// (or nothing when they have exactly one, for older clients).
async function resolvePeer(user, withUserId) {
    if (user.role === 'trainer') {
        if (!withUserId) return null;
        return (await MessageModel.arePaired(user.userId, withUserId)) ? withUserId : null;
    }
    if (!withUserId) {
        const pros = await MessageModel.professionalsOfAthlete(user.userId);
        return pros.length === 1 ? pros[0].id : null;
    }
    return (await MessageModel.arePaired(withUserId, user.userId)) ? withUserId : null;
}

export const getConversations = async (req, res, next) => {
    try {
        if (req.user.role === 'trainer') {
            return res.json({ data: await MessageModel.conversationsForTrainer(req.user.userId) });
        }
        // One conversation per active professional, with last message + unread
        // count (same shape as the trainer list); most recent activity first.
        const pros = await MessageModel.professionalsOfAthlete(req.user.userId);
        const data = await Promise.all(pros.map(async (p) => {
            const [unread, last] = await Promise.all([
                query(`SELECT COUNT(*)::int AS n FROM messages
                        WHERE sender_id = $1 AND recipient_id = $2 AND read_at IS NULL`, [p.id, req.user.userId]),
                query(`SELECT body, created_at, sender_id FROM messages
                        WHERE (sender_id = $1 AND recipient_id = $2) OR (sender_id = $2 AND recipient_id = $1)
                        ORDER BY id DESC LIMIT 1`, [p.id, req.user.userId]),
            ]);
            return {
                ...p, unread: unread[0].n,
                lastBody: last[0]?.body ?? null, lastAt: last[0]?.created_at ?? null, lastSenderId: last[0]?.sender_id ?? null,
            };
        }));
        data.sort((x, y) => (y.lastAt ? new Date(y.lastAt) : 0) - (x.lastAt ? new Date(x.lastAt) : 0));
        res.json({ data });
    } catch (err) { next(err); }
};

export const getMessages = async (req, res, next) => {
    try {
        const peer = await resolvePeer(req.user, req.query.withUserId);
        if (!peer) return res.status(403).json({ error: 'No tenés una conversación con este usuario' });
        const afterId = Number(req.query.afterId) || 0;
        res.json({ data: await MessageModel.thread(req.user.userId, peer, afterId), peerId: peer });
    } catch (err) { next(err); }
};

export const sendMessage = async (req, res, next) => {
    try {
        const body = typeof req.body.body === 'string' ? req.body.body.trim() : '';
        if (!body) return res.status(400).json({ error: 'El mensaje no puede estar vacío' });
        if (body.length > MAX_BODY) {
            return res.status(400).json({ error: `El mensaje no puede superar ${MAX_BODY} caracteres` });
        }
        // The recipient is validated against the pairing rule, never trusted from the client.
        const peer = await resolvePeer(req.user, req.body.recipientId);
        if (!peer) return res.status(403).json({ error: 'No tenés una conversación con este usuario' });
        const msg = await MessageModel.insert({ senderId: req.user.userId, recipientId: peer, body });
        res.status(201).json(msg);
    } catch (err) { next(err); }
};

export const markRead = async (req, res, next) => {
    try {
        const peer = await resolvePeer(req.user, req.body.withUserId);
        if (!peer) return res.status(403).json({ error: 'No tenés una conversación con este usuario' });
        await MessageModel.markRead(req.user.userId, peer);
        res.json({ message: 'Leídos' });
    } catch (err) { next(err); }
};
