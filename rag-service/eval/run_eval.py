import argparse
import json
import os
import sys
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path
from time import perf_counter

import httpx

from .metrics import first_relevant_rank, mrr_at, percentile, recall_at

HERE = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(
        description="Evaluate the seeded retrieval corpus."
    )
    parser.add_argument(
        "--url", default=os.getenv("RAG_SERVICE_URL", "http://localhost:8000")
    )
    parser.add_argument("--token", default=os.getenv("RAG_SERVICE_TOKEN"))
    parser.add_argument("--chunk-count", type=int, required=True)
    parser.add_argument("--min-recall5", type=float, default=0)
    args = parser.parse_args()
    if not args.token:
        parser.error("Set RAG_SERVICE_TOKEN or pass --token")
    if args.chunk_count < 0 or not 0 <= args.min_recall5 <= 1:
        parser.error(
            "Expected a nonnegative chunk count and a recall threshold in [0, 1]"
        )

    rows = []
    misses = []
    modes = Counter()
    headers = {"Authorization": f"Bearer {args.token}"}
    with httpx.Client(base_url=args.url, headers=headers, timeout=30) as client:
        for line in (HERE / "questions.jsonl").read_text(encoding="utf-8").splitlines():
            q = json.loads(line)
            body = {"query": q["query"], "allowed_course_ids": None, "limit": 10}
            start = perf_counter()
            response = client.post("/search", json=body)
            elapsed = (perf_counter() - start) * 1000
            response.raise_for_status()
            data = response.json()
            modes[data["mode"]] += 1
            titles = [item["title"] for item in data["results"]]
            rank = first_relevant_rank(titles, q["relevant_titles"])
            rows.append((q["lang"], rank, elapsed))
            if rank is None or rank > 5:
                position = f"rank {rank}" if rank else "outside top 10"
                top = titles[0] if titles else "(no results)"
                misses.append(
                    f"- {q['id']} · {q['query']} — {position}. First result: {top}."
                )

    mode = ", ".join(f"{name} ({n})" for name, n in sorted(modes.items()))
    report = [
        "# Retrieval evaluation",
        "",
        f"{datetime.now(UTC):%Y-%m-%d} UTC · Mode: {mode} · Indexed chunks: {args.chunk_count}",
        "",
        "| Language | Queries | Recall@1 | Recall@3 | Recall@5 | MRR@10 | p50 (ms) | p95 (ms) |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for group in ["All", *sorted({lang for lang, _, _ in rows})]:
        subset = rows if group == "All" else [row for row in rows if row[0] == group]
        ranks = [rank for _, rank, _ in subset]
        times = [ms for _, _, ms in subset]
        cells = [group, str(len(subset))]
        cells.extend(f"{recall_at(ranks, k):.1%}" for k in (1, 3, 5))
        cells.append(f"{mrr_at(ranks, 10):.3f}")
        cells.extend(f"{percentile(times, p):.1f}" for p in (0.50, 0.95))
        report.append("| " + " | ".join(cells) + " |")
    if misses:
        report.extend(["", "## Misses at five", "", *misses])
    markdown = "\n".join(report) + "\n"
    (HERE / "RESULTS.md").write_text(markdown, encoding="utf-8")
    print(markdown, end="")
    overall = recall_at([rank for _, rank, _ in rows], 5)
    if overall < args.min_recall5:
        print(f"Recall@5 {overall:.4f} is below {args.min_recall5}.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
