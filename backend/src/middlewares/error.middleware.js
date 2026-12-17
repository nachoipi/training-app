// Last Express handler: logs the real error and answers a generic Spanish
// message, so database or library details never reach the browser. Errors that
// carry a 4xx status (bad JSON, body too large) keep it.
export default function errorMiddleware(err, req, res, next) {
    console.error(err.stack || err);
    const status = err.status || 500;
    res.status(status).json({
        error: status < 500 ? 'Solicitud inválida.' : 'Ocurrió un error en el servidor.',
    });
}
