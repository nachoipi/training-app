// Public signup. Two routes share this page:
//   /athlete-signup  free athlete (Login, athlete tab): no coach until one invites them
//   /coach-signup    coach (Login, trainer tab)
// Reuses the Login page styles.
import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register, registerCoach, isAuthenticated } from '../services/authService.js';
import { USERNAME_RE, USERNAME_HELP } from '../utils/constants.js';
import '../styles/login.css';

export default function Signup({ coach = false }) {
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', username: '', password: '' });
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isAuthenticated()) navigate('/dashboard', { replace: true });
    }, [navigate]);

    const set = key => e => { setForm(f => ({ ...f, [key]: e.target.value })); setError(''); };

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        const name = form.name.trim();
        const email = form.email.trim();
        if (!name) return setError('Ingresá tu nombre.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Ingresá un email válido.');
        const username = form.username.trim().toLowerCase();
        if (!USERNAME_RE.test(username)) return setError(USERNAME_HELP);
        if (form.password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.');
        setLoading(true);
        try {
            const data = { name, email, username, password: form.password };
            await (coach ? registerCoach(data) : register(data));
            navigate(coach ? '/dashboard' : '/invitations', { replace: true });
        } catch (err) {
            setError(err.message || 'No pudimos crear tu cuenta.');
        } finally {
            setLoading(false);
        }
    }

    const field = (id, label, props) => (
        <div className="form-group">
            <label className="form-label" htmlFor={id}>{label}</label>
            <div className="input-wrapper">
                <input className="form-input" id={id} style={{ paddingLeft: 14 }}
                    value={form[id]} onChange={set(id)} {...props} />
                {id === 'password' && (
                    <button type="button" className="toggle-pass" aria-label="Mostrar contraseña"
                        onClick={() => setShowPass(s => !s)}>{showPass ? '🙈' : '👁'}</button>
                )}
            </div>
        </div>
    );

    return (
        <div className="login-page">
            <div className="layout">
                <div className="panel-left">
                    <div className="hero-content">
                        <div className="brand-tag"><div className="brand-dot"/><span>{coach ? 'Personal Trainer Portal' : 'Athlete Portal'}</span></div>
                        <h1 className="hero-title">Fit<em>Core</em><br/>Pro</h1>
                        <p className="hero-sub">
                            {coach
                                ? 'Diseñá planes, monitoreá el progreso de tus alumnos y gestioná tu práctica profesional desde un solo lugar.'
                                : 'Creá tu cuenta gratis: armá tus rutinas y explorá el catálogo de ejercicios.'}
                        </p>
                    </div>
                </div>

                <div className="panel-right">
                    <div className="login-header fade-in">
                        <span className="login-label">{coach ? 'Registro de entrenadores' : 'Registro'}</span>
                        <h2 className="login-title">Creá tu<br/><span className="muted">{coach ? 'cuenta de coach' : 'cuenta'}</span></h2>
                    </div>

                    {error && <div className="error-msg"><span>{error}</span></div>}

                    <form onSubmit={handleSubmit} noValidate>
                        {field('name', 'Nombre', { autoComplete: 'name' })}
                        {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
                        {field('username', 'Usuario', { autoComplete: 'username', autoCapitalize: 'none', maxLength: 30 })}
                        {field('password', 'Contraseña (mín. 8 caracteres)', { type: showPass ? 'text' : 'password', autoComplete: 'new-password' })}
                        <button type="submit" className="btn-login" disabled={loading}>
                            {loading ? <span className="spinner"/> : 'Crear mi cuenta'}
                        </button>
                    </form>
                    <div className="login-footer">
                        <Link to="/login" className="forgot-link">Ya tengo cuenta · Iniciar sesión</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
