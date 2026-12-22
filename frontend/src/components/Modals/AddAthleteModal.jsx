// "Agregar alumno" modal (trainer, Alumnos screen): one field, email or
// username. Creates an invitation the athlete answers inside the app; its state
// lives in the Alumnos list.
import React, { useEffect, useState } from 'react';
import { userService } from '../../services/userService.js';
import { Icon } from '../Icon/index.jsx';

export function AddAthleteModal({ open, onClose, onInvited, onShowToast }) {
    const [identifier, setIdentifier] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        setIdentifier(''); setError('');
    }, [open]);

    if (!open) return null;

    // Server messages (e.g. unknown username) are shown under the field.
    async function handleInvite(e) {
        e.preventDefault();
        setError(''); setBusy(true);
        try {
            await userService.createInvite(identifier.trim());
            onShowToast('Invitación enviada');
            onInvited();
            onClose();
        } catch (err) { setError(err.message); }
        finally { setBusy(false); }
    }

    return (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="modal">
                <div className="modal-header">
                    <h2>Agregar alumno</h2>
                    <button className="modal-close" onClick={onClose} aria-label="Cerrar"><Icon name="close" size={18} /></button>
                </div>
                <div className="modal-body">
                    <form onSubmit={handleInvite} noValidate>
                        <p style={{ marginBottom: 12, opacity: 0.8 }}>
                            Tu alumno verá la invitación al iniciar sesión. Si todavía no tiene cuenta, pedile que la cree con ese email (vence en 7 días).
                        </p>
                        <div className="form-group">
                            <label className="form-label" htmlFor="invite-identifier">Email o usuario</label>
                            <input id="invite-identifier" className="form-input" autoCapitalize="none" value={identifier}
                                aria-invalid={!!error}
                                style={error ? { borderColor: 'var(--danger, #f0553c)' } : undefined}
                                onChange={e => { setIdentifier(e.target.value); setError(''); }}
                                placeholder="alumno@correo.com o usuario" />
                            {error && <div role="alert" style={{ marginTop: 6, color: 'var(--danger, #f0553c)' }}>{error}</div>}
                        </div>
                        <button className="btn btn-primary" disabled={busy || !identifier.trim()}>Invitar</button>
                    </form>
                </div>
            </div>
        </div>
    );
}
