import pandas as pd

from pathlib import Path


SOURCE_FILE = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)

POSITIVE_FILE = Path(
    "data/processed/classification/final_positive_labels.csv"
)

NEGATIVE_FILE = Path(
    "data/processed/classification/final_negative_labels.csv"
)

OUTPUT_FILE = Path(
    "data/processed/classification/manual_annotation.csv"
)


# -------------------------------------------------------------------
# LOAD SOURCE JUDGMENTS
# -------------------------------------------------------------------

source = pd.read_parquet(SOURCE_FILE)
source["source_index"] = source.index

positive = pd.read_csv(POSITIVE_FILE)
negative = pd.read_csv(NEGATIVE_FILE)


# -------------------------------------------------------------------
# ADD CANDIDATE LABELS
# -------------------------------------------------------------------

positive["candidate_label"] = 1
negative["candidate_label"] = 0

candidates = pd.concat(
    [positive, negative],
    ignore_index=True,
)


# -------------------------------------------------------------------
# REMOVE DUPLICATES
# -------------------------------------------------------------------

candidates = candidates.drop_duplicates(
    subset=["source_index"]
)


# -------------------------------------------------------------------
# GET FULL JUDGMENT TEXT
# -------------------------------------------------------------------

columns = [
    "source_index",
    "decision_date",
    "case_type",
    "candidate_label",
]

annotation = candidates[columns].copy()

text_lookup = (
    source
    .set_index("source_index")["full_text"]
    .astype(str)
)

annotation["full_text"] = annotation["source_index"].map(
    text_lookup
)


if annotation["full_text"].isna().any():
    raise ValueError("Some judgments could not be matched.")


# -------------------------------------------------------------------
# MANUAL VALIDATION FIELDS
# -------------------------------------------------------------------

annotation["validated_label"] = ""
annotation["validation_status"] = "PENDING"
annotation["validation_notes"] = ""


# -------------------------------------------------------------------
# SORT CHRONOLOGICALLY
# -------------------------------------------------------------------

annotation["decision_date"] = pd.to_datetime(
    annotation["decision_date"]
)

annotation = annotation.sort_values(
    ["decision_date", "source_index"]
).reset_index(drop=True)


# -------------------------------------------------------------------
# SAVE
# -------------------------------------------------------------------

OUTPUT_FILE.parent.mkdir(
    parents=True,
    exist_ok=True,
)

annotation.to_csv(
    OUTPUT_FILE,
    index=False,
)


# -------------------------------------------------------------------
# SUMMARY
# -------------------------------------------------------------------

print("=" * 80)
print("MANUAL CLASSIFICATION ANNOTATION FILE")
print("=" * 80)

print(f"\nTOTAL CANDIDATES: {len(annotation)}")

print("\nCANDIDATE LABELS:")
print(
    annotation["candidate_label"]
    .value_counts()
    .sort_index()
    .rename(
        index={
            0: "GENUINE CANDIDATE",
            1: "FRIVOLOUS/ABUSIVE CANDIDATE",
        }
    )
)

print("\nVALIDATION STATUS:")
print(annotation["validation_status"].value_counts())

print("\nOUTPUT:")
print(OUTPUT_FILE)

print("\nMANUAL ANNOTATION FILE CREATED SUCCESSFULLY")