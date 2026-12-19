from math import ceil
from statistics import mean


def first_relevant_rank(titles, relevant_titles):
    return next(
        (i for i, title in enumerate(titles, 1) if title in relevant_titles), None
    )


def recall_at(ranks, k):
    """Fraction of queries with at least one accepted title in the first k chunks."""
    return mean(rank is not None and rank <= k for rank in ranks)


def mrr_at(ranks, k):
    return mean(1 / rank if rank is not None and rank <= k else 0 for rank in ranks)


def percentile(values, fraction):
    """Nearest-rank percentile, including the maximum for small samples."""
    return sorted(values)[ceil(len(values) * fraction) - 1]
