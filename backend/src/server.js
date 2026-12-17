import app from './app.js';
import { PORT, DATABASE_URL } from './config/env.js';

// Which database this process talks to (host + db name only, never credentials),
// so `npm run dev` (Supabase) and `npm run dev:test` (local) are easy to tell apart.
const dbLabel = () => {
    try {
        const u = new URL(DATABASE_URL);
        return `${u.hostname}${u.pathname}`;
    } catch { return '(DATABASE_URL not set)'; }
};

app.listen(PORT, () => {
    console.log(`\n⚡ FitCore API → http://localhost:${PORT}`);
    console.log(`   DB: ${dbLabel()}`);
    //console.log(`   Trainer: trainer@fitcore.com / 123456`);
    //console.log(`   Atleta:  nacho@fitcore.com   / 123456\n`);
});
