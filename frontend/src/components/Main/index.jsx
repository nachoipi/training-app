// Section router for the main content area. Dashboard.jsx owns all state and
// the `activeSection` string; this component only picks which screen to render
// and forwards the relevant props/handlers.
import React from 'react';
import {
    RoutinesSection,
    SessionsSection,
    ProgressSection,
    ExercisesSection,
} from './Sections.jsx';
import { AthletesSection } from './AthletesSection.jsx';
import { AthleteProfile } from './AthleteProfile.jsx';
import { AthletePlanification } from './AthletePlanification.jsx';
import { AthleteDashboard } from './AthleteDashboard.jsx';
import { AthleteMyPlan } from './AthleteMyPlan.jsx';
import { AthleteMySessions } from './AthleteMySessions.jsx';
import { AthleteMySession } from './AthleteMySession.jsx';
import { TrainerDashboard, TrainerSessionDetail } from './TrainerDashboard.jsx';
import { Profile } from './Profile.jsx';
import { LockedSection, LOCKED_SECTIONS } from './LockedSection.jsx';

export function Main({
    activeSection,
    routines,
    sessions,
    exercises,
    user,
    muscleFilter,
    progressPeriod,
    selectedAthlete,
    selectedPlanification,
    onNewRoutine,
    onOpenDetail,
    onLogSession,
    onDeleteSession,
    onChangePeriod,
    onFilterChange,
    onNewExercise,
    onEditExercise,
    onDeleteExercise,
    onShowToast,
    onOpenAthleteProfile,
    onOpenPlanification,
    onViewPlanification,
    onCopyPlanification,
    onDeletePlanification,
    onPublishPlanification,
    onArchivePlanification,
    onSavePlanification,
    planifications,
    onNavigate,
    selectedSession,
    sessionLogs,
    onOpenSession,
    onSaveSessionLog,
    onAutoSaveSessionLog,
    onDiscardSessionLog,
    onTrainingLock,
    onProfileUpdated,
    theme,
    onToggleTheme,
    onLogout,
    selectedLogKey,
    onOpenSessionDetail,
    onReviewSessionLog,
    className,
    freeAthlete = false,
    inboxCount = 0, // unread notifications; a change refreshes invitation lists
    onInboxChange, // refetch the bell count now instead of at the next poll
}) {
    // Coach-only tabs stay in the menu for a free athlete but render empty.
    if (freeAthlete && LOCKED_SECTIONS[activeSection]) {
        return (
            <main className={`main-content ${className || ''}`}>
                <LockedSection section={activeSection} inboxCount={inboxCount} onInboxChange={onInboxChange} />
            </main>
        );
    }
    return (
        <main className={`main-content ${className || ''}`}>
            {activeSection === 'routines' && (
                <RoutinesSection
                    freeAthlete={freeAthlete}
                    routines={routines}
                    sessions={sessions}
                    user={user}
                    onNewRoutine={onNewRoutine}
                    onOpenDetail={onOpenDetail}
                />
            )}
            {activeSection === 'sessions' && (
                <SessionsSection
                    sessions={sessions}
                    onLogSession={onLogSession}
                    onDeleteSession={onDeleteSession}
                />
            )}
            {activeSection === 'progress' && (
                <ProgressSection
                    sessions={sessions}
                    progressPeriod={progressPeriod}
                    onChangePeriod={onChangePeriod}
                />
            )}
            {activeSection === 'exercises' && (
                <ExercisesSection
                    exercises={exercises}
                    user={user}
                    muscleFilter={muscleFilter}
                    onFilterChange={onFilterChange}
                    onNewExercise={onNewExercise}
                    onEditExercise={onEditExercise}
                    onDeleteExercise={onDeleteExercise}
                />
            )}
            {activeSection === 'my-dashboard' && (
                <AthleteDashboard
                    inboxCount={inboxCount}
                    onInboxChange={onInboxChange}
                    user={user}
                    planifications={planifications}
                    sessionLogs={sessionLogs}
                    onOpenSession={onOpenSession}
                    onNavigate={onNavigate}
                />
            )}
            {activeSection === 'my-plan' && (
                <AthleteMyPlan planifications={planifications} sessionLogs={sessionLogs} onOpenSession={onOpenSession} />
            )}
            {activeSection === 'my-sessions' && (
                <AthleteMySessions planifications={planifications} sessionLogs={sessionLogs} onOpenSession={onOpenSession} />
            )}
            {activeSection === 'my-session' && selectedSession && (
                <AthleteMySession
                    plan={selectedSession.plan}
                    week={selectedSession.week}
                    day={selectedSession.day}
                    sessionLogs={sessionLogs}
                    sessionLog={sessionLogs.find(l =>
                        l.planId === selectedSession.plan.id &&
                        l.week === selectedSession.week &&
                        l.dayNumber === selectedSession.day.dayNumber
                    ) || null}
                    onBack={() => onNavigate(selectedSession.from === 'my-plan' ? 'my-plan' : 'my-sessions')}
                    onSave={onSaveSessionLog}
                    onAutoSave={onAutoSaveSessionLog}
                    onDiscard={onDiscardSessionLog}
                    onTrainingLock={onTrainingLock}
                    onShowToast={onShowToast}
                />
            )}
            {activeSection === 'profile' && (
                <Profile
                    user={user}
                    onShowToast={onShowToast}
                    onProfileUpdated={onProfileUpdated}
                    theme={theme}
                    onToggleTheme={onToggleTheme}
                    onLogout={onLogout}
                />
            )}
            {activeSection === 'trainer-dashboard' && (
                <TrainerDashboard
                    user={user}
                    planifications={planifications}
                    sessionLogs={sessionLogs}
                    onOpenSessionDetail={onOpenSessionDetail}
                    onNavigate={onNavigate}
                    onShowToast={onShowToast}
                />
            )}
            {activeSection === 'session-detail' && selectedLogKey && (() => {
                const log = sessionLogs.find(l =>
                    l.planId === selectedLogKey.planId && l.week === selectedLogKey.week && l.dayNumber === selectedLogKey.dayNumber);
                if (!log) return null;
                return (
                    <TrainerSessionDetail
                        log={log}
                        plan={planifications.find(p => p.id === log.planId)}
                        onBack={() => onNavigate('trainer-dashboard')}
                        onReview={onReviewSessionLog}
                        onShowToast={onShowToast}
                    />
                );
            })()}
            {activeSection === 'athletes' && (
                <AthletesSection inboxCount={inboxCount} onShowToast={onShowToast} onOpenAthleteProfile={onOpenAthleteProfile} />
            )}
            {activeSection === 'athlete-profile' && selectedAthlete && (
                <AthleteProfile
                    athlete={selectedAthlete}
                    planifications={planifications.filter(p => p.athleteId === selectedAthlete.id)}
                    sessionLogs={sessionLogs}
                    onBack={() => onNavigate('athletes')}
                    onOpenPlanification={onOpenPlanification}
                    onViewPlanification={onViewPlanification}
                    onCopyPlanification={onCopyPlanification}
                    onReviewSessionLog={onReviewSessionLog}
                    onDeletePlanification={onDeletePlanification}
                    onPublishPlanification={onPublishPlanification}
                    onArchivePlanification={onArchivePlanification}
                    onShowToast={onShowToast}
                />
            )}
            {activeSection === 'athlete-planification' && selectedAthlete && (
                <AthletePlanification
                    athlete={selectedAthlete}
                    exercises={exercises}
                    routines={routines}
                    planification={selectedPlanification}
                    sessionLogs={sessionLogs}
                    onBack={() => onNavigate('athlete-profile')}
                    onSave={onSavePlanification}
                    onShowToast={onShowToast}
                />
            )}
        </main>
    );
}
