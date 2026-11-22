// Pure ranking and scheduling logic behind recommendations and personalized learning paths.
const { tokenize, bm25Scores } = require('./text');

const LEVEL_RANK = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2 };

/**
 * candidates: [{ id, title, description, level, category, enrollmentCount, minutes, lessonCount }]
 * profile: { query?, favoriteCategories:Set, favoriteLevels:Set, learnedTokens:Set }
 */
function rankCourses(candidates, profile) {
  const queryTokens = tokenize(profile.query || '');
  const relevance = bm25Scores(
    queryTokens,
    candidates.map((c) => tokenize(`${c.title} ${c.title} ${c.description} ${c.category || ''}`)),
  );
  const maxRelevance = Math.max(0, ...relevance) || 1;

  return candidates
    .map((course, i) => {
      const reasons = [];
      let score = 0;

      if (queryTokens.length && relevance[i] > 0) {
        score += 6 * (relevance[i] / maxRelevance);
        reasons.push('matches your goal');
      }
      if (profile.favoriteCategories.has(course.category)) {
        score += 3;
        reasons.push(`same topic as your courses (${course.category})`);
      }
      if (profile.favoriteLevels.has(course.level)) {
        score += 1;
        reasons.push('fits your current level');
      }
      const overlap = tokenize(course.title).filter((t) => profile.learnedTokens.has(t)).length;
      if (overlap) {
        score += overlap;
        reasons.push('builds on what you studied');
      }
      score += Math.min(course.enrollmentCount / 20, 1.5);
      if (course.enrollmentCount >= 3) reasons.push('popular with learners');

      return {
        ...course,
        score: Number(score.toFixed(2)),
        relevant: !queryTokens.length || relevance[i] > 0,
        reason: reasons.length ? reasons.join(', ') : 'good starting point',
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * current: courses from progressService.learningStatus (unfinished ones are kept first).
 * ranked: output of rankCourses for not-yet-enrolled courses.
 */
function planLearningPath({ goal, hoursPerWeek, current, ranked, maxNewCourses = 4 }) {
  const weeklyMinutes = Math.max(1, hoursPerWeek) * 60;

  const inProgress = current
    .filter((c) => c.progress < 100)
    .sort((a, b) => b.progress - a.progress)
    .map((c) => ({
      courseId: c.courseId,
      title: c.title,
      level: c.level,
      status: 'in-progress',
      minutes: c.remainingMinutes,
      reason: c.nextLesson
        ? `${Math.round(c.progress)}% done, next lesson: ${c.nextLesson.title}`
        : `${Math.round(c.progress)}% done`,
    }));

  // Prefer goal-relevant courses, then go from easier to harder so prerequisites come first.
  const pool = ranked.filter((c) => c.relevant);
  const newCourses = (pool.length ? pool : ranked)
    .slice(0, maxNewCourses)
    .sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || b.score - a.score)
    .map((c) => ({
      courseId: c.id,
      title: c.title,
      level: c.level,
      status: 'up-next',
      minutes: c.minutes,
      reason: c.reason,
    }));

  const steps = [...inProgress, ...newCourses].map((step, i) => ({
    order: i + 1,
    ...step,
    estimatedHours: Math.round((step.minutes / 60) * 10) / 10,
  }));

  // Fill each week up to the time budget, splitting a course across weeks when needed.
  const weeks = [];
  let week = { week: 1, minutes: 0, courses: [] };
  for (const step of steps) {
    let left = step.minutes;
    while (left > 0) {
      const take = Math.min(left, weeklyMinutes - week.minutes);
      week.minutes += take;
      if (!week.courses.includes(step.title)) week.courses.push(step.title);
      left -= take;
      if (week.minutes >= weeklyMinutes) {
        weeks.push(week);
        week = { week: week.week + 1, minutes: 0, courses: [] };
      }
    }
  }
  if (week.minutes > 0) weeks.push(week);

  return {
    goal: goal || null,
    hoursPerWeek,
    totalWeeks: weeks.length,
    steps,
    weeks,
  };
}

function percent(done, total) {
  return total ? Math.round((done / total) * 1000) / 10 : 0;
}

/** Consecutive days (ending today or yesterday) with at least one completed lesson. */
function streakDays(dates, now = new Date()) {
  const days = new Set(dates.map((d) => new Date(d).toISOString().slice(0, 10)));
  const cursor = new Date(now);
  if (!days.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  let streak = 0;
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

module.exports = { rankCourses, planLearningPath, percent, streakDays, LEVEL_RANK };
