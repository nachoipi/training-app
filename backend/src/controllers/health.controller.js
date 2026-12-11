import { IS_TEST_DB, DATABASE_URL } from '../config/env.js';

export const getStatus = (req, res) => {
    res.json({
        status: 'ok',
        message: 'FitCore API running',
        version: '2.0.0',
        timestamp: new Date().toISOString(),
    });
};

export const getHealth = (req, res) => {
    const body = { health: 'ok', uptime: process.uptime() };
    // Only on the local test DB (APP_ENV=test): lets the frontend render the
    // red banner. Production responses are unchanged and never name the DB.
    if (IS_TEST_DB) {
        let db = '';
        try { const u = new URL(DATABASE_URL); db = `${u.hostname}${u.pathname}`; } catch {}
        Object.assign(body, { testDb: true, db });
    }
    res.json(body);
};
