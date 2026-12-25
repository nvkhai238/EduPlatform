/**
 * Refuses more than `max` requests per window for the same key.
 * shortcut: counts live in this process; move them to shared storage when running several API instances.
 */
function rateLimit({ max, windowMs = 15 * 60 * 1000, key = (req) => req.ip }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    for (const [id, entry] of hits) if (entry.resetAt <= now) hits.delete(id);

    const id = key(req);
    const entry = hits.get(id) || { count: 0, resetAt: now + windowMs };
    entry.count += 1;
    hits.set(id, entry);
    if (entry.count <= max) return next();

    res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
    return res.status(429).json({ message: 'Too many requests, please try again later' });
  };
}

module.exports = { rateLimit };
