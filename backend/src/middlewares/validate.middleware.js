// Zod request validation. Usage: router.post('/x', validate(schema), handler)
// or validate(schema, 'query') for URL filters.
// On success req.body (or req.query) is replaced with the parsed value, so
// controllers only ever see validated data. On failure responds 400 with the
// first issue's message (Spanish, defined in the schema) to keep the existing
// `{ error }` contract the frontend already reads.
export const validate = (schema, source = 'body') => (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
        return res.status(400).json({ error: result.error.issues[0]?.message || 'Datos inválidos.' });
    }
    req[source] = result.data;
    next();
};
