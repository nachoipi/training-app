// Zod request validation. Usage: router.post('/x', validate(schema), handler).
// On success req.body is replaced with the parsed (trimmed/coerced) value, so
// controllers only ever see validated data. On failure responds 400 with the
// first issue's message (Spanish, defined in the schema) to keep the existing
// `{ error }` contract the frontend already reads.
export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        return res.status(400).json({ error: result.error.issues[0]?.message || 'Datos inválidos.' });
    }
    req.body = result.data;
    next();
};
