import pandas as pd
from pathlib import Path

SPLIT_DIR = Path("data/processed/classification/splits")
SOURCE_FILE = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)

train = pd.read_csv(SPLIT_DIR / "train.csv")
validation = pd.read_csv(SPLIT_DIR / "validation.csv")
test = pd.read_csv(SPLIT_DIR / "test.csv")

splits = {
    "TRAIN": train,
    "VALIDATION": validation,
    "TEST": test,
}

print("=" * 80)
print("CLASSIFICATION DATA LEAKAGE CHECK")
print("=" * 80)

# --------------------------------------------------
# 1. Source-index overlap
# --------------------------------------------------

print("\nSOURCE INDEX OVERLAP")

for a_name, a in splits.items():
    for b_name, b in splits.items():
        if a_name >= b_name:
            continue

        overlap = set(a["source_index"]) & set(b["source_index"])

        print(f"{a_name} ∩ {b_name}: {len(overlap)}")

# --------------------------------------------------
# 2. Load original judgment text
# --------------------------------------------------

source = pd.read_parquet(SOURCE_FILE)

source["source_index"] = source.index

text_lookup = source.set_index("source_index")["full_text"].astype(str)

# --------------------------------------------------
# 3. Exact duplicate check inside each split
# --------------------------------------------------

print("\nEXACT TEXT DUPLICATES WITHIN SPLITS")

for name, df in splits.items():

    texts = df["source_index"].map(text_lookup)

    duplicates = texts.duplicated().sum()

    print(f"{name}: {duplicates}")

# --------------------------------------------------
# 4. Cross-split exact text duplicates
# --------------------------------------------------

print("\nCROSS-SPLIT EXACT TEXT DUPLICATES")

for a_name, a in splits.items():
    for b_name, b in splits.items():

        if a_name >= b_name:
            continue

        a_text = set(
            a["source_index"]
            .map(text_lookup)
        )

        b_text = set(
            b["source_index"]
            .map(text_lookup)
        )

        overlap = a_text & b_text

        print(f"{a_name} ∩ {b_name}: {len(overlap)}")

# --------------------------------------------------
# 5. CNR overlap
# --------------------------------------------------

if "cnr" in source.columns:

    print("\nCNR OVERLAP")

    source_cnr = source.set_index("source_index")["cnr"]

    for a_name, a in splits.items():
        for b_name, b in splits.items():

            if a_name >= b_name:
                continue

            a_cnr = set(
                a["source_index"]
                .map(source_cnr)
                .dropna()
                .astype(str)
            )

            b_cnr = set(
                b["source_index"]
                .map(source_cnr)
                .dropna()
                .astype(str)
            )

            overlap = a_cnr & b_cnr

            print(f"{a_name} ∩ {b_name}: {len(overlap)}")

# --------------------------------------------------
# 6. Final result
# --------------------------------------------------

print("\n" + "=" * 80)
print("LEAKAGE CHECK COMPLETE")
print("=" * 80)