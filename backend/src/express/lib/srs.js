const { localDay, DAY_MS } = require('./day');

// Leitner boxes: each correct review moves a card up and spaces the next one further out.
const INTERVAL_DAYS = [1, 3, 7, 16, 35, 90];
const AGAIN_MS = 10 * 60 * 1000;

/** Next box and due date. Cards become due at local midnight, whatever the hour of the last review. */
function schedule(box, grade, now = new Date()) {
  if (grade === 'again') return { box: 0, dueAt: new Date(now.getTime() + AGAIN_MS) };
  const step = Math.min(box + (grade === 'easy' ? 1 : 0), INTERVAL_DAYS.length - 1);
  const day = localDay(new Date(now.getTime() + INTERVAL_DAYS[step] * DAY_MS));
  return { box: step + 1, dueAt: new Date(`${day}T00:00:00+07:00`) };
}

module.exports = { schedule, INTERVAL_DAYS };
