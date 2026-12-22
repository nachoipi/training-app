// UI enums. Domain data (exercises, athletes, routines, sessions) lives in
// Supabase and is loaded via the API — see frontend/src/services/*.

// Intensity 1–4 used by session logging. Each entry pairs an Icon registry
// name with the visible Spanish label so consumers can render either or both.
export const INTENSITY_LABELS = {
    1: { icon: 'zzz',   label: 'Suave' },
    2: { icon: 'flex',  label: 'Normal' },
    3: { icon: 'flame', label: 'Intenso' },
    4: { icon: 'bolt',  label: 'Extremo' },
};

// Exercise type taxonomy. Same shape as INTENSITY_LABELS.
export const TYPE_ICONS = {
    fuerza:    { icon: 'barbell', label: 'Fuerza' },
    cardio:    { icon: 'run',     label: 'Cardio' },
    movilidad: { icon: 'stretch', label: 'Movilidad' },
};
export const DAYS = [
    { key: 'Lun', label: 'L' }, { key: 'Mar', label: 'M' }, { key: 'Mié', label: 'X' },
    { key: 'Jue', label: 'J' }, { key: 'Vie', label: 'V' }, { key: 'Sáb', label: 'S' },
    { key: 'Dom', label: 'D' },
];

// Muscle groups for primary_muscles / secondary_muscles. Slugs are stored
// in the DB; labels are what trainers see in the UI.
export const MUSCLE_OPTIONS = [
    { value: 'pecho',    label: 'Pecho' },
    { value: 'espalda',  label: 'Espalda' },
    { value: 'piernas',  label: 'Piernas' },
    { value: 'hombros',  label: 'Hombros' },
    { value: 'brazos',   label: 'Brazos' },
    { value: 'core',     label: 'Core' },
];

// Controlled equipment list. Extend here (no migration needed — the DB column
// is a free VARCHAR; the list is enforced only by the editor UI).
export const EQUIPMENT_OPTIONS = [
    { value: 'barra',           label: 'Barra' },
    { value: 'mancuernas',      label: 'Mancuernas' },
    { value: 'polea',           label: 'Polea' },
    { value: 'maquina',         label: 'Máquina' },
    { value: 'peso-corporal',   label: 'Peso corporal' },
    { value: 'banda-elastica',  label: 'Banda elástica' },
    { value: 'kettlebell',      label: 'Kettlebell' },
    { value: 'otros',           label: 'Otros' },
];

export const MUSCLE_LABELS = Object.fromEntries(MUSCLE_OPTIONS.map(o => [o.value, o.label]));
export const EQUIPMENT_LABELS = Object.fromEntries(EQUIPMENT_OPTIONS.map(o => [o.value, o.label]));

// Session summary self-evaluation scale (athlete's rating of how the session went), shared by
// the athlete's summary card and the coach's session history.
export const SELF_EVALUATION_LABELS = { '1': 'Muy mala', '2': 'Mala', '3': 'Normal', '4': 'Buena', '5': 'Excelente' };

// Exercise kinds (`kind` on a plan / routine exercise; rests use `isRest` instead). Chosen when
// the trainer adds a row. Kinds in EXERCISE_KINDS_HIDDEN_IN_PLAN (warm-up) are left out of the
// athlete's "Mi Plan" view; they still show when the athlete runs the session.
export const EXERCISE_KIND_LABELS = {
    exercise: 'Ejercicio',
    warmup: 'Calentamiento',
    cooldown: 'Enfriamiento',
    other: 'Otro',
    mobility: 'Movilidad',
};
// Background tint of a row's exercise name, by kind (`rest` is the rest row, which is not in
// EXERCISE_KIND_LABELS because it is a different kind of row).
export const EXERCISE_KIND_COLORS = {
    warmup: 'rgba(239, 68, 68, 0.30)',
    exercise: 'rgba(34, 197, 94, 0.26)',
    cooldown: 'rgba(59, 130, 246, 0.30)',
    other: 'rgba(234, 179, 8, 0.30)',
    mobility: 'rgba(168, 85, 247, 0.30)',
    rest: 'rgba(128, 128, 128, 0.20)',
};
// Solid versions of the same colours, for small markers (dots) that must stay vivid.
export const EXERCISE_KIND_SOLID = {
    warmup: '#ef4444', exercise: '#22c55e', cooldown: '#3b82f6', other: '#eab308', mobility: '#a855f7', rest: '#8a8f98',
};
export const EXERCISE_KINDS_HIDDEN_IN_PLAN = ['warmup'];

// Same rule as the backend (schemas/auth.schemas.js) and the DB constraint.
export const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
export const USERNAME_HELP = 'El usuario debe tener de 3 a 30 caracteres: letras, números, punto, guion o guion bajo.';
