const DAY_MS = 86400000;

/** Calendar day in Vietnam (GMT+7) as YYYY-MM-DD, so days roll over at local midnight. */
const localDay = (date = new Date()) => new Date(date.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);

module.exports = { localDay, DAY_MS };
