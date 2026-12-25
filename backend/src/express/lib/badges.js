// [id, statistic, target]. Labels live in the frontend.
const BADGES = [
  ['first-lesson', 'lessons', 1],
  ['ten-lessons', 'lessons', 10],
  ['first-course', 'courses', 1],
  ['week-streak', 'longestStreak', 7],
  ['perfect-quiz', 'perfectQuizzes', 1],
  ['helper', 'answers', 5],
];

const badges = (stats) =>
  BADGES.map(([id, stat, target]) => ({ id, value: Math.min(stats[stat], target), target, earned: stats[stat] >= target }));

/** Longest run of consecutive YYYY-MM-DD days. */
function longestStreak(days) {
  const numbers = [...new Set(days)].map((day) => Date.parse(day) / 86400000).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  numbers.forEach((n, i) => {
    run = n === numbers[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

module.exports = { badges, longestStreak };
