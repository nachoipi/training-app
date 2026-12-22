// Full-screen invitation shown right after an athlete logs in or signs up
// (/invitations): accept or reject each pending one, or leave it for later (it
// stays on Inicio). Goes straight to the app when there is none. Reuses the
// Login page styles.
import React, { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { getCurrentUser } from '../services/authService.js';
import { userService } from '../services/userService.js';
import '../styles/login.css';

export default function Invitations() {
    const user = getCurrentUser();
    const [items, setItems] = useState(null); // null while loading
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (user?.role !== 'athlete') return;
        // If the list can't be read, don't block the app.
        userService.listInvitations().then(r => setItems(r.data)).catch(() => setItems([]));
    }, []);

    if (user?.role !== 'athlete' || items?.length === 0) return <Navigate to="/dashboard" replace />;

    const invite = items?.[0];

    // Answers the one on screen; the next shows up, or the app when none is left.
    async function answer(accept) {
        setLoading(true); setError('');
        try {
            await userService.answerInvitation(invite.id, accept);
            setItems(list => list.filter(i => i.id !== invite.id));
        } catch (err) {
            setError(err.message || 'No pudimos responder la invitación.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div className="layout">
                <div className="panel-left">
                    <div className="hero-content">
                        <div className="brand-tag"><div className="brand-dot"/><span>Athlete Portal</span></div>
                        <h1 className="hero-title">Fit<em>Core</em><br/>Pro</h1>
                        <p className="hero-sub">
                            Seguí tus rutinas, registrá cada sesión y visualizá tu progreso en tiempo real.
                        </p>
                    </div>
                </div>

                <div className="panel-right">
                    {!invite ? <p className="hero-sub">Cargando…</p> : (
                        <>
                            <div className="login-header fade-in">
                                <span className="login-label">Invitación de {invite.trainerName}</span>
                                <h2 className="login-title">Hola,<br/><span className="muted">{user.name}</span></h2>
                            </div>
                            {error && <div className="error-msg"><span>{error}</span></div>}
                            <p className="hero-sub">
                                {invite.trainerName} te invitó a entrenar con su planificación. Se suma a tus entrenadores actuales.
                            </p>
                            <button type="button" className="btn-login" disabled={loading} onClick={() => answer(true)}>
                                {loading ? <span className="spinner"/> : 'Aceptar invitación'}
                            </button>
                            <button type="button" className="btn-reject" disabled={loading} onClick={() => answer(false)}>
                                Rechazar
                            </button>
                            <div className="login-footer">
                                <Link to="/dashboard" className="forgot-link">Decidir más tarde</Link>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
