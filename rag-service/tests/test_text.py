import pytest

from app.text import bm25_scores, fold, tokenize


def test_js_golden_text():
    text = "ĐỖ đậu! Lộ trình học C++/C# và Node.js 01 a Z café 漢字"
    assert fold(text) == "do dau! lo trinh hoc c++/c# va node.js 01 a z cafe 漢字"
    assert tokenize(text) == ["dau", "c++", "c#", "node", "js", "01", "cafe"]


def test_js_golden_bm25():
    docs = [["node", "api", "api"], [], ["node", "js"], ["sql"]]
    assert bm25_scores(["node", "api", "node"], docs) == pytest.approx(
        [1.7808566375520418, 0, 0.6049284484886795, 0], rel=1e-15
    )


def test_chunk_text_matches_node_goldens():
    import json
    from pathlib import Path

    from app.text import chunk_text

    for case in json.loads(Path(__file__).with_name("chunk_golden.json").read_text()):
        assert chunk_text(case["text"]) == case["expected"]
