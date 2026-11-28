const PASS_RATIO = 0.7;

/**
 * Grades answers (option index per question, in question order) on the server.
 * Returns per-question correctness and explanations, never the answer key itself.
 */
function gradeQuiz(questions, answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw Object.assign(new Error(`Expected ${questions.length} answers`), { status: 400 });
  }
  const results = questions.map((q, i) => ({
    questionId: q.id,
    correct: answers[i] === q.correctIndex,
    explanation: q.explanation || null,
  }));
  const correct = results.filter((r) => r.correct).length;
  const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  return { score, correct, total: questions.length, passed: score >= PASS_RATIO * 100, results };
}

/**
 * Turns fill-in-the-blank items ({ question, answer }) into multiple choice: the other answers are
 * the distractors. Used to draft quizzes without an LLM.
 */
function clozeToMultipleChoice(cloze) {
  const answers = cloze.map((c) => c.answer);
  return cloze
    .map((c, i) => {
      const distractors = answers.filter((a, j) => j !== i && a.toLowerCase() !== c.answer.toLowerCase()).slice(0, 3);
      if (!distractors.length) return null;
      // Deterministic position so the same content drafts the same quiz.
      const correctIndex = i % (distractors.length + 1);
      const options = [...distractors];
      options.splice(correctIndex, 0, c.answer);
      return { prompt: c.question, options, correctIndex, explanation: `Đáp án: ${c.answer}` };
    })
    .filter(Boolean);
}

module.exports = { gradeQuiz, clozeToMultipleChoice, PASS_RATIO };
