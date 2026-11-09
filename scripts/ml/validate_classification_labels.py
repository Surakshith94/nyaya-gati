import pandas as pd
import re

SOURCE = "data/raw/legal_judgments/indian_high_court_sample.parquet"
POSITIVE = "data/processed/classification/final_positive_labels.csv"
NEGATIVE = "data/processed/classification/final_negative_labels.csv"

df = pd.read_parquet(SOURCE).reset_index(drop=True)
positive = pd.read_csv(POSITIVE)
negative = pd.read_csv(NEGATIVE)

TARGET = re.compile(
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

print("=" * 80)
print("LABEL VALIDATION")
print("=" * 80)

print("\nPOSITIVE CASES:", len(positive))
print("NEGATIVE CASES:", len(negative))

# Check target terminology in negative cases.
negative_hits = []

for _, row in negative.iterrows():
    idx = int(row["source_index"])
    text = str(df.loc[idx, "full_text"])

    matches = TARGET.findall(text)

    if matches:
        negative_hits.append(
            {
                "source_index": idx,
                "matches": sorted(set(m.lower() for m in matches)),
            }
        )

print("\nNEGATIVE CASES WITH TARGET TERMS:", len(negative_hits))

if negative_hits:
    print("\nFIRST 20 NEGATIVE HITS:")
    for item in negative_hits[:20]:
        print(item)

# Distribution comparison.
positive["decision_date"] = pd.to_datetime(
    positive["decision_date"], errors="coerce"
)

negative["decision_date"] = pd.to_datetime(
    negative["decision_date"], errors="coerce"
)

positive["year"] = positive["decision_date"].dt.year
negative["year"] = negative["decision_date"].dt.year

print("\n" + "=" * 80)
print("CASE TYPE COMPARISON")
print("=" * 80)

print("\nPOSITIVE:")
print(positive["case_type"].fillna("").value_counts())

print("\nNEGATIVE:")
print(negative["case_type"].fillna("").value_counts())

print("\n" + "=" * 80)
print("YEAR COMPARISON")
print("=" * 80)

print("\nPOSITIVE:")
print(positive["year"].value_counts().sort_index())

print("\nNEGATIVE:")
print(negative["year"].value_counts().sort_index())

# Text length comparison.
positive_lengths = []

for _, row in positive.iterrows():
    idx = int(row["source_index"])
    positive_lengths.append(
        len(str(df.loc[idx, "full_text"]))
    )

negative_lengths = negative["text_length"].tolist()

print("\n" + "=" * 80)
print("TEXT LENGTH COMPARISON")
print("=" * 80)

print("\nPOSITIVE:")
print(pd.Series(positive_lengths).describe())

print("\nNEGATIVE:")
print(pd.Series(negative_lengths).describe())
