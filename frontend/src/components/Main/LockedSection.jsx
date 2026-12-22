// What an athlete with no coach sees on the coach-only tabs: the screen title
// and an empty page explaining how to unlock it (the API also answers 403). Its
// Inicio is also where a pending coach invitation is answered.
import React from 'react';
import { EmptyState } from '../Common/index.jsx';
import { SectionTitle } from '../TopBar/SectionTitle.jsx';
import { InvitationCard } from './InvitationCard.jsx';

export const LOCKED_SECTIONS = {
    'my-dashboard': { title: 'Inicio',       subtitle: 'Tu resumen de entrenamiento',         icon: 'home' },
    'my-plan':      { title: 'Mi Plan',      subtitle: 'Sesiones asignadas por tu entrenador', icon: 'calendar' },
    'my-sessions':  { title: 'Mis Sesiones', subtitle: 'Sesiones creadas por tu entrenador',   icon: 'calendar-check' },
    'my-session':   { title: 'Sesión',       subtitle: 'Sesiones creadas por tu entrenador',   icon: 'calendar-check' },
    'sessions':     { title: 'Registro',     subtitle: 'Seguí cada sesión de entrenamiento',   icon: 'barbell' },
    'progress':     { title: 'Progreso',     subtitle: 'Visualizá tu evolución en el tiempo',  icon: 'chart-up' },
};

export function LockedSection({ section, inboxCount, onInboxChange }) {
    const { title, subtitle, icon } = LOCKED_SECTIONS[section];
    return (
        <section className="section">
            <SectionTitle title={title} subtitle={subtitle} />
            {section === 'my-dashboard' && <InvitationCard refreshKey={inboxCount} onAnswered={onInboxChange} />}
            <EmptyState
                icon={icon} title="Necesitás un entrenador"
                subtitle="Tu cuenta es gratuita. Para tener plan, sesiones y progreso necesitás un entrenador: pedile una invitación a tu email o usuario."
            />
        </section>
    );
}
