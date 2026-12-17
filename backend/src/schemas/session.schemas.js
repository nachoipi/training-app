// Shape of a Registro entry (POST /api/sessions), applied by validate() in
// session.routes.js. Turns bad dates or numbers into a 400 instead of a
// database error. Unknown keys (id, routineName) are dropped: the server sets
// both itself.
import { z } from 'zod';

const duration = 'La duración debe ser un número de minutos entre 1 y 1440.';
const intensity = 'La intensidad debe ser un número entre 1 y 4.';

export const createSessionSchema = z.object({
    date:      z.iso.date({ error: 'La fecha no es válida.' }),
    routineId: z.string({ error: 'Rutina inválida.' }).nullish(),
    // Optional in the form: empty stays empty.
    duration:  z.union([z.literal(''), z.null(), z.coerce.number().int(duration).min(1, duration).max(1440, duration)], { error: duration }).optional(),
    notes:     z.string({ error: 'Las notas no son válidas.' }).max(2000, 'Las notas no pueden superar 2000 caracteres.').nullish(),
    intensity: z.coerce.number({ error: intensity }).int(intensity).min(1, intensity).max(4, intensity).nullish(),
});
