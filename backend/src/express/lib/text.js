// Pure text helpers for retrieval. Vietnamese diacritics are folded so "lộ trình" matches "lo trinh".
const STOP_WORDS = new Set(
  (
    'a an and are as at be by for from how in is it of on or that the this to what when where which who why with ' +
    'do does i me my you your can about into than then there their them we our not no yes ' +
    'la cua va cac nhung cho voi trong mot nay khi de thi duoc nao gi ve tu toi ban minh hay giup em anh chi oi a nhe ' +
    // Planning filler words, so goals like "lap lo trinh hoc backend 6 gio moi tuan" match on "backend".
    'lap lo trinh hoc gio moi tuan ngay muon ke hoach roadmap plan path learning learn study week weeks hour hours per want'
  ).split(' '),
);

function fold(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function tokenize(text) {
  return fold(text)
    .split(/[^a-z0-9+#]+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

/** Splits long text into chunks on paragraph/sentence boundaries; trailing sentences carry over as overlap. */
function chunkText(text, maxChars = 900, overlap = 200) {
  const clean = String(text || '').replace(/\r/g, '').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const pieces = clean
    .split(/\n{2,}|(?<=[.!?])\s+/)
    .map((piece) => piece.trim())
    .filter(Boolean)
    // A single piece longer than maxChars is hard-split.
    .flatMap((piece) => {
      if (piece.length <= maxChars) return [piece];
      const parts = [];
      for (let i = 0; i < piece.length; i += maxChars) parts.push(piece.slice(i, i + maxChars));
      return parts;
    });

  const chunks = [];
  let current = [];
  let length = 0;
  for (const piece of pieces) {
    if (current.length && length + piece.length + 1 > maxChars) {
      chunks.push(current.join(' '));
      const carry = [];
      let carried = 0;
      for (let i = current.length - 1; i >= 0 && carried + current[i].length <= overlap; i -= 1) {
        carry.unshift(current[i]);
        carried += current[i].length + 1;
      }
      current = carry;
      length = carried;
    }
    current.push(piece);
    length += piece.length + 1;
  }
  if (current.length) chunks.push(current.join(' '));
  return chunks;
}

/** BM25 scores of every document against the query. docs: array of token arrays. */
function bm25Scores(queryTokens, docs, k1 = 1.4, b = 0.75) {
  const n = docs.length;
  if (!n || !queryTokens.length) return docs.map(() => 0);

  const avgLen = docs.reduce((sum, d) => sum + d.length, 0) / n || 1;
  const df = new Map();
  for (const doc of docs) {
    for (const term of new Set(doc)) df.set(term, (df.get(term) || 0) + 1);
  }

  const uniqueQuery = [...new Set(queryTokens)];
  return docs.map((doc) => {
    const tf = new Map();
    for (const term of doc) tf.set(term, (tf.get(term) || 0) + 1);
    let score = 0;
    for (const term of uniqueQuery) {
      const f = tf.get(term);
      if (!f) continue;
      const idf = Math.log(1 + (n - df.get(term) + 0.5) / (df.get(term) + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.length) / avgLen));
    }
    return score;
  });
}

function cosine(a, b) {
  if (!a?.length || a.length !== b?.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Fill-in-the-blank questions from retrieved passages; used for quiz generation without an LLM. */
function clozeQuestions(passages, count = 5) {
  const questions = [];
  const seen = new Set();
  for (const passage of passages) {
    for (const sentence of passage.content.split(/\n+|(?<=[.!?])\s+/)) {
      if (questions.length >= count) return questions;
      const clean = sentence.trim();
      if (clean.length < 40 || clean.length > 220) continue;
      const words = clean.match(/[\p{L}\p{N}+#]{5,}/gu) || [];
      const answer = words
        .filter((w) => !seen.has(w.toLowerCase()) && tokenize(w).length)
        .sort((a, b) => b.length - a.length)[0];
      if (!answer) continue;
      seen.add(answer.toLowerCase());
      questions.push({
        question: clean.replace(answer, '_____'),
        answer,
        ref: passage.ref,
      });
    }
  }
  return questions;
}

function slugify(text) {
  return (
    fold(text)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'article'
  );
}

module.exports = { fold, tokenize, chunkText, bm25Scores, cosine, slugify, clozeQuestions };
