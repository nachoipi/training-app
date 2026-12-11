import React from 'react';
import { SectionTitle } from '../TopBar/SectionTitle.jsx';
import { PlanFold } from './PlanFold.jsx';
import { isPlanArchivedForAthlete, planTitle } from '../../utils/helpers.js';

export function AthleteMySessions({ planifications, sessionLogs, onOpenSession }) {
    function isCompleted(planId, week, dayNumber) {
        return sessionLogs.some(l => l.planId === planId && l.week === week && l.dayNumber === dayNumber && l.completed);
    }

    return (
        <section className="section">
            <SectionTitle title="Mis Sesiones" subtitle="Sesiones creadas por tu entrenador" />

            {planifications.length === 0 ? (
                <p className="profile-empty">Todavía no tenés sesiones asignadas.</p>
            ) : (
                [...planifications.filter(p => !isPlanArchivedForAthlete(p, sessionLogs)), ...planifications.filter(p => isPlanArchivedForAthlete(p, sessionLogs))].map(plan => {
                    const archived = isPlanArchivedForAthlete(plan, sessionLogs);
                    const Wrapper = archived ? PlanFold : React.Fragment;
                    return (
                    <Wrapper key={plan.id} {...(archived ? { name: planTitle(plan) } : {})}>
                    <div className="plan-sessions-group">
                        {!archived && <div className="plan-sessions-group-title">{planTitle(plan)}</div>}
                        <div className="assigned-routines-list">
                            {Array.from({ length: plan.weeks }, (_, w) => (
                                (plan.weekDays?.[w] ?? plan.days ?? []).map(day => {
                                    const done = isCompleted(plan.id, w + 1, day.dayNumber);
                                    return (
                                        <div
                                            key={`${plan.id}-${w}-${day.dayNumber}`}
                                            className={`assigned-routine-row${done ? ' assigned-routine-row--completed' : ''}`}
                                        >
                                            <div className="assigned-routine-info">
                                                <span className="assigned-routine-name">
                                                    Semana {w + 1} - Día {day.dayNumber}
                                                </span>
                                            </div>
                                            <button
                                                className={`btn btn-sm ${done ? 'btn-success' : 'btn-primary'}`}
                                                onClick={() => onOpenSession({ plan, week: w + 1, day })}
                                            >
                                                {done ? 'Ver Sesión' : 'Realizar Sesión'}
                                            </button>
                                        </div>
                                    );
                                })
                            ))}
                        </div>
                    </div>
                    </Wrapper>
                    );
                })
            )}
        </section>
    );
}
