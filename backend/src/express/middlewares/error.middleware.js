/** Error carrying an HTTP status; the error handler sends it as { message }. */
function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

/** Forwards a rejected async handler to the error handler (Express 4 does not). */
const asyncHandler = (fn) => (req, res, next) => fn(req, res).catch(next);

function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// Maps known Prisma errors to HTTP codes; everything else is a 500 without internals leaking.
function errorHandler(err, _req, res, _next) {
  // 503 is thrown on purpose when an outside service (the LLM) is down.
  if ((err?.status >= 400 && err.status < 500) || err?.status === 503) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ message: 'Resource not found' });
  }
  if (err?.code === 'P2002') {
    return res.status(409).json({ message: 'Resource already exists' });
  }
  if (err?.code === 'P2003') {
    return res.status(400).json({ message: 'Related resource does not exist' });
  }

  console.error(err);
  const expose = process.env.NODE_ENV !== 'production' && err instanceof Error;
  return res.status(500).json({ message: expose ? err.message : 'Internal server error' });
}

module.exports = {
  httpError,
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
