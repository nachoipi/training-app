// Pending coach invitations on the athlete's Inicio, with Aceptar / Rechazar.
// It lives here (not only in the bell) because opening a notification deletes it.
import React, { useEffect, useState } from 'react';
import { userService } from '../../services/userService.js';

export function InvitationCard({ refreshKey, onAnswered }) {
    const [items, setItems] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        userService.listInvitations().then(r => setItems(r.data)).catch(() => {});
    }, [refreshKey]);

    async function answer(id, accept) {
        setBusy(true); setError('');
        try {
            await userService.answerInvitation(id, accept);
            // A new coach unlocks sections and brings plans: reload everything.
            if (accept) return window.location.reload();
            setItems(list => list.filter(i => i.id !== id));
            onAnswered?.(); // the server dropped the notification: update the bell now
        } catch (err) { setError(err.message); }
        setBusy(false);
    }

    return (
        <>
            {items.map(i => (
                <div key={i.id} className="invitation-card">
                    <span><strong>{i.trainerName}</strong> te invitó a entrenar.</span>
                    <div className="invitation-card-actions">
                        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => answer(i.id, true)}>Aceptar</button>
                        <button type="button" className="btn btn-light" disabled={busy} onClick={() => answer(i.id, false)}>Rechazar</button>
                    </div>
                </div>
            ))}
            {error && <p role="alert" className="profile-empty">{error}</p>}
        </>
    );
}
