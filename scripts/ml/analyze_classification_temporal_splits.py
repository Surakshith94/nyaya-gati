import pandas as pd
from pathlib import Path

POSITIVE = Path(
    "data/processed/classification/final_positive_labels.csv"
)

NEGATIVE = Path(
    "data/processed/classification/final_negative_labels.csv"
)


# --------------------------------------------------
# Load labels
# --------------------------------------------------

positive = pd.read_csv(POSITIVE)
negative = pd.read_csv(NEGATIVE)

positive["label"] = 1
negative["label"] = 0

df = pd.concat(
    [
        positive[["source_index", "decision_date", "case_type", "label"]],
        negative[["source_index", "decision_date", "case_type", "label"]],
    ],
    ignore_index=True,
)

df["decision_date"] = pd.to_datetime(df["decision_date"])

df = df.sort_values(
    ["decision_date", "source_index"]
).reset_index(drop=True)


# --------------------------------------------------
# Candidate cutoff analysis
# --------------------------------------------------

cutoffs = [
    "2023-01-01",
    "2023-06-01",
    "2023-07-01",
    "2023-08-01",
    "2023-09-01",
    "2023-10-01",
    "2023-11-01",
    "2025-01-01",
    "2025-03-01",
    "2025-04-01",
    "2025-05-01",
    "2025-06-01",
    "2025-07-01",
    "2025-08-01",
    "2025-09-01",
    "2025-10-01",
    "2025-11-01",
]

print("=" * 100)
print("TEMPORAL SPLIT CUTOFF ANALYSIS")
print("=" * 100)

print(
    f"\nTOTAL CASES: {len(df)}"
    f"\nTOTAL POSITIVE: {(df['label'] == 1).sum()}"
    f"\nTOTAL NEGATIVE: {(df['label'] == 0).sum()}"
)

print("\n")

for cutoff in cutoffs:

    cutoff = pd.Timestamp(cutoff)

    before = df[df["decision_date"] < cutoff]
    after = df[df["decision_date"] >= cutoff]

    print("=" * 100)
    print(f"CUTOFF: {cutoff.date()}")

    print(
        f"BEFORE: {len(before):3d} "
        f"(positive={int((before['label'] == 1).sum()):2d}, "
        f"negative={int((before['label'] == 0).sum()):2d})"
    )

    print(
        f"AFTER : {len(after):3d} "
        f"(positive={int((after['label'] == 1).sum()):2d}, "
        f"negative={int((after['label'] == 0).sum()):2d})"
    )


# --------------------------------------------------
# Print yearly distribution
# --------------------------------------------------

print("\n" + "=" * 100)
print("YEARLY CLASS DISTRIBUTION")
print("=" * 100)

df["year"] = df["decision_date"].dt.year

year_table = (
    df.groupby(["year", "label"])
    .size()
    .unstack(fill_value=0)
)

year_table.columns = [
    "GENUINE" if c == 0 else "FRIVOLOUS/ABUSIVE"
    for c in year_table.columns
]

print(year_table.to_string())