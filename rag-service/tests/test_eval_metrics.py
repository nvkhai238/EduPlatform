import pytest

from eval.metrics import first_relevant_rank, mrr_at, percentile, recall_at


@pytest.mark.parametrize(
    "titles, labels, expected_rank",
    [
        (["A", "B"], ["A"], 1),
        (["B"], ["A"], None),
        (["B", "B", "A"], ["A"], 3),
        (["X", "B", "A"], ["A", "B"], 2),
    ],
)
def test_first_relevant_rank(titles, labels, expected_rank):
    assert first_relevant_rank(titles, labels) == expected_rank


def test_aggregate_cutoffs():
    ranks = [1, None, 3, 2, 11]
    assert recall_at(ranks, 1) == 1 / 5
    assert recall_at(ranks, 3) == recall_at(ranks, 5) == 3 / 5
    assert mrr_at(ranks, 10) == pytest.approx((1 + 1 / 3 + 1 / 2) / 5)


def test_latency_nearest_rank():
    values = list(range(20, 0, -1))
    assert percentile(values, 0.5) == 10
    assert percentile(values, 0.95) == 19
