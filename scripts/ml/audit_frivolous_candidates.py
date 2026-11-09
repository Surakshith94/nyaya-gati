import pandas as pd
from pathlib import Path
import re


INPUT = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)


PATTERNS = {
    "frivolous": r"\bfrivolous\b",
    "vexatious": r"\bvexatious\b",
    "frivolous_and_vexatious": r"frivolous.{0,100}vexatious|vexatious.{0,100}frivolous",
    "abuse_of_process": r"abuse of (the )?process",
    "abuse_of_court": r"abuse of (the )?court",
    "misuse_of_process": r"misuse of (the )?process",
    "no_merit": r"\bno merit\b|\bwithout merit\b",
    "impose_costs": r"costs.{0,100}(frivolous|vexatious|abuse)",
}


def main():
    df = pd.read_parquet(INPUT)

    text = (
        df["full_text"]
        .fillna("")
        .astype(str)
        .str.lower()
    )

    print("TOTAL JUDGMENTS:", len(df))
    print()

    results = {}

    for name, pattern in PATTERNS.items():
        matches = text.str.contains(
            pattern,
            regex=True,
            na=False,
        )

        results[name] = matches

        print(f"{name:30} {matches.sum():6}")

    any_candidate = pd.DataFrame(results).any(axis=1)

    print()
    print("ANY CANDIDATE:", any_candidate.sum())

    print()
    print("CANDIDATE PERCENTAGE:")
    print(round(any_candidate.mean() * 100, 2), "%")

    candidates = df.loc[
        any_candidate,
        [
            "cnr",
            "decision_date",
            "case_type",
            "disposal_nature_normalized",
            "full_text",
        ],
    ].copy()

    candidates["matched_terms"] = [
        ", ".join(
            name
            for name, mask in results.items()
            if mask.iloc[i]
        )
        for i in candidates.index
    ]

    output = Path(
        "data/processed/classification/frivolous_candidates.parquet"
    )

    output.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    candidates.to_parquet(
        output,
        index=False,
    )

    print()
    print("Saved:", output)
    print("Candidate rows:", len(candidates))


if __name__ == "__main__":
    main()