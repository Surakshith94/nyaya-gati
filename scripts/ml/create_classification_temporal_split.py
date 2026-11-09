import pandas as pd
from pathlib import Path


# --------------------------------------------------
# Paths
# --------------------------------------------------

POSITIVE_FILE = Path(
    "data/processed/classification/final_positive_labels.csv"
)

NEGATIVE_FILE = Path(
    "data/processed/classification/final_negative_labels.csv"
)

OUTPUT_DIR = Path(
    "data/processed/classification/splits"
)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------
# Load labels
# --------------------------------------------------

positive = pd.read_csv(POSITIVE_FILE)
negative = pd.read_csv(NEGATIVE_FILE)

positive["label"] = 1
negative["label"] = 0


# --------------------------------------------------
# Combine
# --------------------------------------------------

df = pd.concat(
    [
        positive,
        negative,
    ],
    ignore_index=True,
)


df["decision_date"] = pd.to_datetime(
    df["decision_date"]
)


# --------------------------------------------------
# Remove accidental duplicate source rows
# --------------------------------------------------

df = df.drop_duplicates(
    subset=["source_index"],
    keep="first",
)


# --------------------------------------------------
# Sort chronologically
# --------------------------------------------------

df = df.sort_values(
    ["decision_date", "source_index"]
).reset_index(drop=True)


# --------------------------------------------------
# Temporal boundaries
# --------------------------------------------------

train = df[
    df["decision_date"] < "2025-01-01"
].copy()

validation = df[
    (df["decision_date"] >= "2025-01-01")
    & (df["decision_date"] < "2025-04-01")
].copy()

test = df[
    df["decision_date"] >= "2025-04-01"
].copy()


# --------------------------------------------------
# Safety checks
# --------------------------------------------------

assert len(train) > 0
assert len(validation) > 0
assert len(test) > 0

assert train["decision_date"].max() < validation["decision_date"].min()
assert validation["decision_date"].max() < test["decision_date"].min()

train_ids = set(train["source_index"])
validation_ids = set(validation["source_index"])
test_ids = set(test["source_index"])

assert not train_ids & validation_ids
assert not train_ids & test_ids
assert not validation_ids & test_ids


# --------------------------------------------------
# Save only required split metadata
# --------------------------------------------------

columns = [
    "source_index",
    "decision_date",
    "case_type",
    "label",
]

train[columns].to_csv(
    OUTPUT_DIR / "train.csv",
    index=False,
)

validation[columns].to_csv(
    OUTPUT_DIR / "validation.csv",
    index=False,
)

test[columns].to_csv(
    OUTPUT_DIR / "test.csv",
    index=False,
)


# --------------------------------------------------
# Report
# --------------------------------------------------

print("=" * 80)
print("FINAL TEMPORAL CLASSIFICATION SPLIT")
print("=" * 80)

for name, data in [
    ("TRAIN", train),
    ("VALIDATION", validation),
    ("TEST", test),
]:

    print(f"\n{name}")

    print(f"Cases: {len(data)}")

    print(
        f"Date range: "
        f"{data['decision_date'].min().date()} "
        f"-> "
        f"{data['decision_date'].max().date()}"
    )

    print("\nClass distribution:")

    counts = data["label"].value_counts().sort_index()

    print(
        f"GENUINE: {counts.get(0, 0)}"
    )

    print(
        f"FRIVOLOUS/ABUSIVE: {counts.get(1, 0)}"
    )


# --------------------------------------------------
# Final overlap check
# --------------------------------------------------

print("\n" + "=" * 80)
print("OVERLAP CHECK")
print("=" * 80)

print(
    "Train ∩ Validation:",
    len(train_ids & validation_ids)
)

print(
    "Train ∩ Test:",
    len(train_ids & test_ids)
)

print(
    "Validation ∩ Test:",
    len(validation_ids & test_ids)
)

print("\nSPLIT CREATED SUCCESSFULLY")