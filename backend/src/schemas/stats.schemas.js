// Query of GET /api/stats, applied by validate(..., 'query') in stats.routes.js.
// `days` is the look-back window; anything that isn't a sane number is a 400.
import { z } from 'zod';

const days = 'El período debe ser un número de días entre 1 y 3650.';

export const statsQuerySchema = z.object({
    days: z.preprocess(
        v => (v === '' ? undefined : v),
        z.coerce.number({ error: days }).int(days).min(1, days).max(3650, days).default(30)),
});
