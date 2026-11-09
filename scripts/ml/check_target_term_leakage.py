import pandas as pd
import re

from pathlib import Path


SOURCE_FILE = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)

SPLIT_DIR = Path(
    "data/processed/classification/splits"
)


TARGET_TERMS = {
    "frivolous": r"\bfrivolous\b",
    "vexatious": r"\bvexatious\b",
    "abuse_of_process": r"\babuse\s+of\s+(?:the\s+)?process\b",
    "abuse_of_court": r"\babuse\s+of\s+(?:the\s+)?court\b",
    "misuse_of_process": r"\bmisuse\s+of\s+(?:the\s+)?process\b",
}


# -------------------------------------------------------------------
# LOAD DATA
# -------------------------------------------------------------------

source = pd.read_parquet(SOURCE_FILE)
source["source_index"] = source.index

text_lookup = (
    source
    .set_index("source_index")["full_text"]
    .astype(str)
)


train = pd.read_csv(SPLIT_DIR / "train.csv")
validation = pd.read_csv(SPLIT_DIR / "validation.csv")
test = pd.read_csv(SPLIT_DIR / "test.csv")


for df in [train, validation, test]:
    df["full_text"] = df["source_index"].map(text_lookup)

    if df["full_text"].isna().any():
        raise ValueError("Missing judgment text.")


# -------------------------------------------------------------------
# TERM AUDIT
# -------------------------------------------------------------------

def audit_split(name, df):

    print("\n" + "=" * 80)
    print(f"{name.upper()} TARGET-TERM AUDIT")
    print("=" * 80)

    print(f"\nTOTAL CASES: {len(df)}")

    for label, label_name in [
        (0, "GENUINE"),
        (1, "FRIVOLOUS/ABUSIVE"),
    ]:

        subset = df[df["label"] == label]

        print("\n" + "-" * 80)
        print(f"{label_name}: {len(subset)}")
        print("-" * 80)

        for term_name, pattern in TARGET_TERMS.items():

            matches = subset["full_text"].str.contains(
                pattern,
                case=False,
                regex=True,
                na=False,
            )

            count = matches.sum()

            print(
                f"{term_name:<25} "
                f"{count:>3} / {len(subset):<3}"
                f" ({count / len(subset) * 100:.1f}%)"
            )

        any_target = subset["full_text"].apply(
            lambda text: any(
                re.search(
                    pattern,
                    text,
                    flags=re.IGNORECASE,
                )
                for pattern in TARGET_TERMS.values()
            )
        )

        print(
            f"\nANY TARGET TERM: "
            f"{any_target.sum()} / {len(subset)}"
            f" ({any_target.mean() * 100:.1f}%)"
        )


# -------------------------------------------------------------------
# RUN AUDIT
# -------------------------------------------------------------------

audit_split("TRAIN", train)
audit_split("VALIDATION", validation)
audit_split("TEST", test)


# -------------------------------------------------------------------
# CROSS-SPLIT SUMMARY
# -------------------------------------------------------------------

print("\n" + "=" * 80)
print("CROSS-SPLIT TARGET-TERM SUMMARY")
print("=" * 80)

all_data = pd.concat(
    [
        train.assign(split="TRAIN"),
        validation.assign(split="VALIDATION"),
        test.assign(split="TEST"),
    ],
    ignore_index=True,
)

for term_name, pattern in TARGET_TERMS.items():

    matches = all_data["full_text"].str.contains(
        pattern,
        case=False,
        regex=True,
        na=False,
    )

    print(f"\n{term_name}")

    print(
        all_data.loc[matches, "label"]
        .value_counts()
        .sort_index()
        .rename(
            index={
                0: "GENUINE",
                1: "FRIVOLOUS/ABUSIVE",
            }
        )
        .to_string()
    )


print("\n" + "=" * 80)
print("TARGET-TERM LEAKAGE AUDIT COMPLETE")
print("=" * 80)