import pandas as pd
import re

INPUT = "data/processed/classification/frivolous_candidates.parquet"
OUTPUT = "data/processed/classification/frivolous_contexts.csv"

df = pd.read_parquet(INPUT)

PATTERNS = [
    "frivolous",
    "vexatious",
    "abuse of process",
    "abuse of the process",
    "abuse of court",
    "abuse of the court",
    "misuse of process",
]

rows = []

for idx, row in df.iterrows():
    text = str(row["full_text"])
    lower = text.lower()

    for pattern in PATTERNS:
        start = 0

        while True:
            pos = lower.find(pattern, start)

            if pos == -1:
                break

            context_start = max(0, pos - 500)
            context_end = min(len(text), pos + len(pattern) + 800)

            context = text[context_start:context_end]

            rows.append({
                "source_index": idx,
                "decision_date": row["decision_date"],
                "case_type": row["case_type"],
                "matched_term": pattern,
                "context": context.replace("\n", " "),
            })

            start = pos + len(pattern)

contexts = pd.DataFrame(rows)

contexts.to_csv(
    OUTPUT,
    index=False,
    encoding="utf-8",
)

print("CONTEXTS:", len(contexts))
print("OUTPUT:", OUTPUT)

print("\nTERM COUNTS:")
print(contexts["matched_term"].value_counts())

print("\nFIRST 30 CONTEXTS:\n")

for i, row in contexts.head(30).iterrows():
    print("=" * 100)
    print("SOURCE:", row["source_index"])
    print("TERM:", row["matched_term"])
    print("DATE:", row["decision_date"])
    print("TYPE:", row["case_type"])
    print("-" * 100)
    print(row["context"])
    print()

