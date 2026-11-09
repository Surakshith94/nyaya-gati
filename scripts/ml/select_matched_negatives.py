import pandas as pd
import numpy as np

POSITIVE = "data/processed/classification/final_positive_labels.csv"
NEGATIVE = "data/processed/classification/negative_candidates.csv"
OUTPUT = "data/processed/classification/final_negative_labels.csv"

positives = pd.read_csv(POSITIVE)
negatives = pd.read_parquet(NEGATIVE)

# Make dates usable.
positives["decision_date"] = pd.to_datetime(
    positives["decision_date"], errors="coerce"
)

negatives["decision_date"] = pd.to_datetime(
    negatives["decision_date"], errors="coerce"
)

# Add year.
positives["year"] = positives["decision_date"].dt.year
negatives["year"] = negatives["decision_date"].dt.year

# Text length for positives from original dataset.
source = pd.read_parquet(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
).reset_index(drop=True)

positives["text_length"] = positives["source_index"].apply(
    lambda x: len(str(source.loc[int(x), "full_text"]))
)

# Deterministic random generator.
rng = np.random.default_rng(42)

selected = []
available = negatives.copy()

for _, pos in positives.sort_values("source_index").iterrows():

    if len(available) == 0:
        break

    pos_year = pos["year"]
    pos_type = str(pos["case_type"]).strip()

    # Prefer same case type and same year.
    pool = available[
        (available["case_type"].fillna("").astype(str).str.strip() == pos_type)
        & (available["year"] == pos_year)
    ].copy()

    # If unavailable, same case type within +/- 2 years.
    if len(pool) == 0 and pd.notna(pos_year):
        pool = available[
            (available["case_type"].fillna("").astype(str).str.strip() == pos_type)
            & (available["year"].between(pos_year - 2, pos_year + 2))
        ].copy()

    # If still unavailable, same year.
    if len(pool) == 0 and pd.notna(pos_year):
        pool = available[
            available["year"] == pos_year
        ].copy()

    # Final fallback: entire remaining pool.
    if len(pool) == 0:
        pool = available.copy()

    # Match document length.
    target_length = pos["text_length"]

    pool["length_distance"] = (
        np.abs(pool["text_length"] - target_length)
    )

    pool = pool.sort_values("length_distance").head(20)

    # Randomly choose among the closest matches.
    chosen = pool.iloc[
        rng.integers(0, len(pool))
    ]

    selected.append(
        {
            "source_index": int(chosen["source_index"]),
            "decision_date": chosen["decision_date"],
            "case_type": chosen["case_type"],
            "label": "GENUINE",
            "matched_positive_source": int(pos["source_index"]),
            "text_length": int(chosen["text_length"]),
        }
    )

    available = available[
        available["source_index"] != chosen["source_index"]
    ]

result = pd.DataFrame(selected)

result.to_csv(OUTPUT, index=False)

print("SELECTED NEGATIVES:", len(result))
print("OUTPUT:", OUTPUT)

print("\nCASE TYPE DISTRIBUTION:")
print(result["case_type"].value_counts())

print("\nYEAR DISTRIBUTION:")
print(
    pd.to_datetime(result["decision_date"], errors="coerce")
    .dt.year
    .value_counts()
    .sort_index()
)

print("\nTEXT LENGTH:")
print(result["text_length"].describe())

print("\nMATCHED POSITIVE SOURCES:")
print(result["matched_positive_source"].nunique())
