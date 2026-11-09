import re
from pathlib import Path

import pandas as pd


SPLIT_DIR = Path(
    "data/processed/classification/leakage_safe_splits"
)

TARGET_PATTERN = re.compile(
    r"\b("
    r"frivolous|"
    r"vexatious|"
    r"abuse\s+of\s+process|"
    r"abuse\s+of\s+court|"
    r"misuse\s+of\s+process"
    r")\b",
    flags=re.IGNORECASE,
)


def load_split(name):
    return pd.read_parquet(
        SPLIT_DIR / f"{name}.parquet"
    )


def main():
    train = load_split("train")
    validation = load_split("validation")
    test = load_split("test")

    print("LEAKAGE-SAFE SPLIT VERIFICATION")
    print()

    # Basic counts
    print("CASE COUNTS")
    print("Train:", len(train))
    print("Validation:", len(validation))
    print("Test:", len(test))
    print("Total:", len(train) + len(validation) + len(test))
    print()

    # Label counts
    print("LABEL COUNTS")

    for name, df in [
        ("TRAIN", train),
        ("VALIDATION", validation),
        ("TEST", test),
    ]:
        print(
            name,
            "Genuine:",
            (df["label"] == 0).sum(),
            "Frivolous/Abusive:",
            (df["label"] == 1).sum(),
        )

    print()

    # Target-term leakage
    print("TARGET-TERM CHECK")

    for name, df in [
        ("TRAIN", train),
        ("VALIDATION", validation),
        ("TEST", test),
    ]:
        matches = df["masked_text"].apply(
            lambda text: bool(TARGET_PATTERN.search(str(text)))
        ).sum()

        print(name, "target-term rows:", matches)

    print()

    # Source overlap
    train_ids = set(train["source_index"])
    validation_ids = set(validation["source_index"])
    test_ids = set(test["source_index"])

    print("SOURCE OVERLAP")
    print("Train ∩ Validation:", len(train_ids & validation_ids))
    print("Train ∩ Test:", len(train_ids & test_ids))
    print("Validation ∩ Test:", len(validation_ids & test_ids))

    print()

    # Exact text overlap
    train_text = set(train["masked_text"])
    validation_text = set(validation["masked_text"])
    test_text = set(test["masked_text"])

    print("EXACT MASKED-TEXT OVERLAP")
    print("Train ∩ Validation:", len(train_text & validation_text))
    print("Train ∩ Test:", len(train_text & test_text))
    print("Validation ∩ Test:", len(validation_text & test_text))

    print()

    # Assertions
    assert len(train) == 72
    assert len(validation) == 36
    assert len(test) == 50

    assert (train["label"] == 0).sum() == 42
    assert (train["label"] == 1).sum() == 30

    assert (validation["label"] == 0).sum() == 13
    assert (validation["label"] == 1).sum() == 23

    assert (test["label"] == 0).sum() == 32
    assert (test["label"] == 1).sum() == 18

    assert len(train_ids & validation_ids) == 0
    assert len(train_ids & test_ids) == 0
    assert len(validation_ids & test_ids) == 0

    assert len(train_text & validation_text) == 0
    assert len(train_text & test_text) == 0
    assert len(validation_text & test_text) == 0

    for df in [train, validation, test]:
        assert not df["masked_text"].isna().any()
        assert not df["label"].isna().any()

        assert (
            df["masked_text"]
            .apply(lambda text: not bool(TARGET_PATTERN.search(str(text))))
            .all()
        )

    print("ALL LEAKAGE-SAFE CHECKS PASSED")


if __name__ == "__main__":
    main()