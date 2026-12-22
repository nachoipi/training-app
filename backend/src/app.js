// Express app: mounts every /api router (plus the notifications, chat and inbox
// routers), serves the built frontend in production and wires error handling.
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes          from './routes/auth.routes.js';
import exerciseRoutes      from './routes/exercise.routes.js';
import routineRoutes       from './routes/routine.routes.js';
import sessionRoutes       from './routes/session.routes.js';
import planificationRoutes from './routes/planification.routes.js';
import sessionLogRoutes    from './routes/sessionLog.routes.js';
import athleteRoutes       from './routes/athlete.routes.js';
import invitationRoutes    from './routes/invitation.routes.js';
import userRoutes          from './routes/user.routes.js';
import statsRoutes         from './routes/stats.routes.js';
import healthRoutes        from './routes/health.routes.js';
import mediaProxyRoutes    from './routes/mediaProxy.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import chatRoutes         from './routes/chat.routes.js';
import inboxRoutes        from './routes/inbox.routes.js';
import errorMiddleware     from './middlewares/error.middleware.js';

const app = express();

// Behind Render's proxy: trust one hop so req.ip (rate limiter) is the client IP.
app.set('trust proxy', 1);
app.use(express.json());

app.use('/api/auth',           authRoutes);
app.use('/api/exercises',      exerciseRoutes);
app.use('/api/routines',       routineRoutes);
app.use('/api/sessions',       sessionRoutes);
app.use('/api/planifications', planificationRoutes);
app.use('/api/session-logs',   sessionLogRoutes);
app.use('/api/athletes',       athleteRoutes);
app.use('/api/invitations',    invitationRoutes);
app.use('/api/users',          userRoutes);
app.use('/api/stats',          statsRoutes);
app.use('/api/media',          mediaProxyRoutes);
app.use('/api/notifications',  notificationRoutes);
app.use('/api/chat',           chatRoutes);
app.use('/api/inbox',          inboxRoutes);
app.use('/api',                healthRoutes);

// Serve the built frontend when present (production deploys where backend
// and frontend share one origin). Local dev runs the Vite dev server
// separately, so frontend/dist won't exist and this block is skipped.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get(/^(?!\/api).*/, (req, res) => {
        res.sendFile(path.join(frontendDist, 'index.html'));
    });
}

app.use((req, res) => {
    res.status(404).json({ error: 'Not Found', path: req.path });
});

app.use(errorMiddleware);

export default app;
