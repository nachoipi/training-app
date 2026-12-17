// Shape of an athlete's session save (POST /api/session-logs), applied by
// validate() in sessionLog.routes.js before the controller stores the payload.
//
// Every object is a looseObject on purpose: the body is stored as-is in
// session_logs.payload, so dropping a field the schema doesn't know (clocks,
// rest timer, anything the app adds later) would silently lose athlete data.
// Values are lenient too: a half-typed session is auto-saved while training.
import { z } from 'zod';

const invalid = 'Los datos de la sesión no son válidos.';

// Typed in a stepper or input, so either text or number.
const value = z.union([z.string().max(100, invalid), z.number()], { error: invalid }).nullish();
const comment = z.string({ error: invalid }).max(5000, 'El comentario es demasiado largo (máx 5000 caracteres).').nullish();
const text = z.string({ error: invalid }).max(2000, invalid).nullish();

// Week and day are part of the log's key.
const keyNumber = z.coerce.number({ error: invalid }).int(invalid).min(1, invalid);

const serie = z.looseObject({
    position:    z.string({ error: invalid }),
    serieIndex:  keyNumber,
    actualReps:  value,
    actualCarga: value,
    done:        z.boolean({ error: invalid }).optional(),
}, { error: invalid });

const exerciseSummary = z.looseObject({
    position:  z.string({ error: invalid }),
    comment,
    rpe:       value,
    videoUrl:  text,
    videoPath: text,
}, { error: invalid });

const sessionSummary = z.looseObject({
    dateTime:       value,
    durationMin:    value,
    selfEvaluation: value,
    effortLevel:    value,
    comment,
}, { error: invalid });

export const saveSessionLogSchema = z.looseObject({
    planId:            z.string({ error: invalid }).min(1, invalid),
    week:              keyNumber,
    dayNumber:         keyNumber,
    completed:         z.boolean({ error: invalid }),
    exercises:         z.array(serie, { error: invalid }).optional(),
    exerciseSummaries: z.array(exerciseSummary, { error: invalid }).optional(),
    sessionSummary:    sessionSummary.nullish(),
}, { error: invalid });
