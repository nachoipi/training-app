// "Cambiar contraseña" modal (Mi Perfil, both roles): current password, new
// password and its confirmation. Length and confirmation are checked here for
// fast feedback; the server re-checks the length and verifies the current
// password. On success the fresh JWT returned by the API replaces the stored one.
import React, { useEffect, useState } from 'react';
import { userService } from '../../services/userService.js';
import { setToken } from '../../services/authService.js';
import { Icon } from '../Icon/index.jsx';

const MIN = 8;
const MAX = 72;

export function ChangePasswordModal({ open, onClose, onShowToast }) {
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    // Never keep typed passwords around between openings.
    useEffect(() => {
        if (!open) return;
        setCurrent(''); setNext(''); setConfirm(''); setError('');
    }, [open]);

    if (!open) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        if (next.length < MIN || next.length > MAX) {
            setError(`La nueva contraseña debe tener entre ${MIN} y ${MAX} caracteres.`);
            return;
        }
        if (next !== confirm) {
            setError('La confirmación no coincide con la nueva contraseña.');
            return;
        }
        if (next === current) {
            setError('La nueva contraseña debe ser distinta de la actual.');
            return;
        }
        setError(''); setBusy(true);
        try {
            const { token } = await userService.changePassword(current, next);
            if (token) setToken(token);
            onShowToast('Contraseña actualizada');
            onClose();
        } catch (err) {
            setError(err.message || 'No se pudo cambiar la contraseña.');
        } finally { setBusy(false); }
    }

    const field = (id, label, value, set, autoComplete) => (
        <div className="form-group">
            <label className="form-label" htmlFor={id}>{label}</label>
            <input id={id} className="form-input" type="password" value={value} autoComplete={autoComplete}
                maxLength={MAX} onChange={e => { set(e.target.value); setError(''); }} />
        </div>
    );

    return (
        <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="modal">
                <div className="modal-header">
                    <h2>Cambiar contraseña</h2>
                    <button className="modal-close" onClick={onClose} aria-label="Cerrar"><Icon name="close" size={18} /></button>
                </div>
                <div className="modal-body">
                    <form onSubmit={handleSubmit} noValidate>
                        {field('pw-current', 'Contraseña actual', current, setCurrent, 'current-password')}
                        {field('pw-new', 'Nueva contraseña', next, setNext, 'new-password')}
                        {field('pw-confirm', 'Confirmar nueva contraseña', confirm, setConfirm, 'new-password')}
                        {error && <div role="alert" style={{ marginBottom: 12, color: 'var(--danger, #f0553c)' }}>{error}</div>}
                        <button className="btn btn-primary" disabled={busy || !current || !next || !confirm}>
                            {busy ? 'Guardando…' : 'Cambiar contraseña'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
