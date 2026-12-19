import math
import re
import unicodedata
from collections import Counter

_STOP_WORD_TEXT = (
    "a an and are as at be by for from how in is it of on or that the this to what when where which who why with "
    "do does i me my you your can about into than then there their them we our not no yes "
    "la cua va cac nhung cho voi trong mot nay khi de thi duoc nao gi ve tu toi ban minh hay giup em anh chi oi a nhe "
    "lap lo trinh hoc gio moi tuan ngay muon ke hoach roadmap plan path learning learn study week weeks hour hours per want"
)
STOP_WORDS = set(_STOP_WORD_TEXT.split())


def fold(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text or "")
    return (
        re.sub(r"[\u0300-\u036f]", "", decomposed)
        .replace("Đ", "D")
        .replace("đ", "d")
        .lower()
    )


def tokenize(text: str) -> list[str]:
    return [
        word
        for word in re.split("[^a-z0-9+#]+", fold(text))
        if len(word) > 1 and word not in STOP_WORDS
    ]


def bm25_scores(query_tokens, docs, k1=1.4, b=0.75):
    n = len(docs)
    if not n or not query_tokens:
        return [0] * n
    avg_len = sum(map(len, docs)) / n or 1
    df = Counter(term for doc in docs for term in set(doc))
    query = dict.fromkeys(query_tokens)
    scores = []
    for doc in docs:
        tf = Counter(doc)
        score = 0.0
        for term in query:
            if f := tf[term]:
                idf = math.log(1 + (n - df[term] + 0.5) / (df[term] + 0.5))
                score += (
                    idf * f * (k1 + 1) / (f + k1 * (1 - b + b * len(doc) / avg_len))
                )
        scores.append(score)
    return scores


# ECMAScript whitespace for trim() and the sentence separator.
_JS_SPACE = (
    "\t\n\v\f\r \xa0\u1680"
    + "".join(map(chr, range(0x2000, 0x200B)))
    + "\u2028\u2029\u202f\u205f\u3000\ufeff"
)
_BOUNDARY = re.compile(r"\n{2,}|(?<=[.!?])[" + _JS_SPACE + r"]+")


def chunk_text(text: str, max_chars: int = 900, overlap: int = 200) -> list[str]:
    clean = text.replace("\r", "").strip(_JS_SPACE)
    if not clean:
        return []
    # JavaScript measures and slices strings in UTF-16 code units.
    if len(clean.encode("utf-16-le", "surrogatepass")) <= 2 * max_chars:
        return [clean]
    chunks = []
    current = []
    length = 0
    for piece in _BOUNDARY.split(clean):
        encoded = piece.strip(_JS_SPACE).encode("utf-16-le", "surrogatepass")
        for start in range(0, len(encoded), 2 * max_chars):
            part = encoded[start : start + 2 * max_chars]
            size = len(part) // 2
            if current and length + size + 1 > max_chars:
                chunks.append(" ".join(value for value, _ in current))
                carried = 0
                keep = len(current)
                while keep and carried + current[keep - 1][1] <= overlap:
                    keep -= 1
                    carried += current[keep][1] + 1
                current = current[keep:]
                length = carried
            current.append((part.decode("utf-16-le", "surrogatepass"), size))
            length += size + 1
    if current:
        chunks.append(" ".join(value for value, _ in current))
    return chunks
