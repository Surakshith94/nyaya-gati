import pandas as pd
from pathlib import Path


INPUT_PATH = Path(
    "data/processed/classification/leakage_safe_dataset.parquet"
)

OUTPUT_DIR = Path(
    "data/processed/classification/leakage_safe_splits"
)


TRAIN_END = pd.Timestamp("2025-01-01")
VALIDATION_END = pd.Timestamp("2025-04-01")


def main():
    df = pd.read_parquet(INPUT_PATH)

    df["decision_date"] = pd.to_datetime(df["decision_date"])

    df = df.sort_values(
        ["decision_date", "source_index"]
    ).reset_index(drop=True)

    train = df[df["decision_date"] < TRAIN_END].copy()

    validation = df[
        (df["decision_date"] >= TRAIN_END)
        & (df["decision_date"] < VALIDATION_END)
    ].copy()

    test = df[
        df["decision_date"] >= VALIDATION_END
    ].copy()

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    columns = [
        "source_index",
        "decision_date",
        "case_type",
        "label",
        "masked_text",
    ]

    train[columns].to_parquet(
        OUTPUT_DIR / "train.parquet",
        index=False,
    )

    validation[columns].to_parquet(
        OUTPUT_DIR / "validation.parquet",
        index=False,
    )

    test[columns].to_parquet(
        OUTPUT_DIR / "test.parquet",
        index=False,
    )

    print("LEAKAGE-SAFE TEMPORAL SPLIT")
    print()

    for name, data in [
        ("TRAIN", train),
        ("VALIDATION", validation),
        ("TEST", test),
    ]:
        print(name)
        print("Cases:", len(data))

        if len(data):
            print(
                "Date range:",
                data["decision_date"].min().date(),
                "->",
                data["decision_date"].max().date(),
            )

        print("GENUINE:", (data["label"] == 0).sum())
        print("FRIVOLOUS/ABUSIVE:", (data["label"] == 1).sum())
        print()

    train_ids = set(train["source_index"])
    validation_ids = set(validation["source_index"])
    test_ids = set(test["source_index"])

    print("OVERLAP CHECK")
    print("Train ∩ Validation:", len(train_ids & validation_ids))
    print("Train ∩ Test:", len(train_ids & test_ids))
    print("Validation ∩ Test:", len(validation_ids & test_ids))

    if train_ids & validation_ids:
        raise ValueError("Train/validation overlap detected.")

    if train_ids & test_ids:
        raise ValueError("Train/test overlap detected.")

    if validation_ids & test_ids:
        raise ValueError("Validation/test overlap detected.")

    print()
    print("SPLIT CREATED SUCCESSFULLY")
    print("OUTPUT:", OUTPUT_DIR)


if __name__ == "__main__":
    main()