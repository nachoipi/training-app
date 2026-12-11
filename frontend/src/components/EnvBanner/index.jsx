// Red strip shown on every screen while the backend runs on the LOCAL test
// database (`npm run dev:test`, APP_ENV=test). Asks GET /api/health once:
// production never returns `testDb`, so nothing renders there. While visible
// it adds `has-env-banner` to <html>, which pushes the fixed TopBar, the
// sidebar/content and the inbox panels down by --env-banner-h (EnvBanner.css).
import { useEffect, useState } from 'react';
import './EnvBanner.css';

export default function EnvBanner() {
    const [db, setDb] = useState(null);

    useEffect(() => {
        let alive = true;
        fetch('/api/health')
            .then(r => (r.ok ? r.json() : null))
            .then(h => { if (alive && h?.testDb) setDb(h.db || 'local'); })
            .catch(() => {});
        return () => { alive = false; };
    }, []);

    useEffect(() => {
        if (!db) return undefined;
        document.documentElement.classList.add('has-env-banner');
        return () => document.documentElement.classList.remove('has-env-banner');
    }, [db]);

    if (!db) return null;
    return (
        <div className="env-banner" role="status">
            <span className="env-banner-text">
                Base de datos de prueba local
                <span className="env-banner-detail"> ({db}) · los cambios no afectan a Supabase</span>
            </span>
        </div>
    );
}
