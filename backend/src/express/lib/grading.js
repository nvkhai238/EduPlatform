const PASS_SCORE = 70;

/**
 * Turns the model's marks into a score out of 100. Points are clamped to the rubric, so nothing written in a
 * submission can earn more than a criterion is worth. Null when the marks do not match the rubric.
 */
function scoreRubric(rubric, criteria) {
  if (criteria.length !== rubric.length) return null;
  const marks = rubric.map(({ name, points: max }, i) => ({
    name,
    max,
    points: Math.max(0, Math.min(max, Math.round(criteria[i].points))),
    comment: criteria[i].comment,
  }));
  const total = rubric.reduce((sum, r) => sum + r.points, 0);
  return { score: Math.round((marks.reduce((sum, m) => sum + m.points, 0) / total) * 100), criteria: marks };
}

module.exports = { scoreRubric, PASS_SCORE };
