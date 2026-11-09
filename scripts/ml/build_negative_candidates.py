import pandas as pd
import re

SOURCE = "data/raw/legal_judgments/indian_high_court_sample.parquet"
POSITIVE = "data/processed/classification/final_positive_labels.csv"
OUTPUT = "data/processed/classification/negative_candidates.csv"

df = pd.read_parquet(SOURCE).reset_index(drop=True)
positives = pd.read_csv(POSITIVE)

positive_ids = set(positives["source_index"].astype(int))

# Strong exclusion terms.
# We do not want obvious positive/ambiguous cases in the negative pool.
EXCLUDE = re.compile(
    r"\b("
    r"frivolous|"
    r"vexatious|"
    r"abuse of process|"
    r"abuse of the process|"
    r"abuse of court|"
    r"abuse of the court|"
    r"misuse of process|"
    r"misuse of the process"
    r")\b",
    re.I,
)

# Avoid extremely short judgments.
MIN_LENGTH = 1500

rows = []

for idx, row in df.iterrows():

    if idx in positive_ids:
        continue

    text = str(row["full_text"])

    if len(text) < MIN_LENGTH:
        continue

    # Remove cases containing the target terminology.
    # This makes the negative class cleaner.
    if EXCLUDE.search(text):
        continue

    rows.append(
        {
            "source_index": idx,
            "decision_date": row["decision_date"],
            "case_type": row["case_type"],
            "text_length": len(text),
            "full_text": text,
        }
    )

result = pd.DataFrame(rows)

result.to_parquet(OUTPUT, index=False)

print("NEGATIVE CANDIDATES:", len(result))
print("OUTPUT:", OUTPUT)

if len(result):
    print("\nDATE RANGE:")
    print("MIN:", result["decision_date"].min())
    print("MAX:", result["decision_date"].max())

    print("\nCASE TYPES:")
    print(result["case_type"].value_counts().head(15))

    print("\nTEXT LENGTH:")
    print(result["text_length"].describe())
