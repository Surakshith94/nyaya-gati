from pathlib import Path
import sys

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from ml.features.timeline_strict_split import strict_temporal_case_split


SNAPSHOTS_PATH = Path(
    "data/processed/xkdr/xkdr_bhc_hearing_snapshots.csv"
)
HEARINGS_PATH = Path(
    "data/raw/xkdr/xkdr_bhc_hearings.csv"
)
OUTPUT_DIR = Path("data/processed/xkdr/hearing_delay")

DELAY_THRESHOLD_DAYS = 60

FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]


def build_target(snapshots, hearings):
    snapshots = snapshots.copy()
    hearings = hearings.copy()

    snapshots["snapshot_date"] = pd.to_datetime(
        snapshots["snapshot_date"]
    )
    hearings["hearing_date"] = pd.to_datetime(
        hearings["hearing_date"]
    )

    # Find the first hearing occurring after each snapshot.
    merged = hearings.merge(
        snapshots[["filing_no", "snapshot_date"]],
        on="filing_no",
        how="inner",
    )

    merged = merged[
        merged["hearing_date"].values
        > merged["snapshot_date"].values
    ]

    next_hearing = (
        merged
        .groupby(["filing_no", "snapshot_date"])["hearing_date"]
        .min()
        .rename("next_hearing_date")
        .reset_index()
    )

    snapshots = snapshots.merge(
        next_hearing,
        on=["filing_no", "snapshot_date"],
        how="left",
    )

    snapshots["future_hearing_gap_days"] = (
        snapshots["next_hearing_date"]
        - snapshots["snapshot_date"]
    ).dt.days

    # Only snapshots with an observed future hearing are eligible.
    snapshots = snapshots[
        snapshots["future_hearing_gap_days"].notna()
    ].copy()

    snapshots["future_prolonged_delay"] = (
        snapshots["future_hearing_gap_days"]
        >= DELAY_THRESHOLD_DAYS
    ).astype(int)

    # Remove information that belongs to the future.
    # These columns are not allowed in the ML dataset.
    snapshots = snapshots.drop(
        columns=[
            "next_hearing_date",
            "actual_case_duration_days",
        ]
    )

    return snapshots


def verify_dataset(df, name):
    forbidden = {
        "next_hearing_date",
    }

    feature_columns = set(FEATURE_COLUMNS)

    assert not forbidden.intersection(df.columns), (
        f"{name}: future-information columns present"
    )

    assert feature_columns.issubset(df.columns), (
        f"{name}: required features missing"
    )

    assert df["future_prolonged_delay"].isin([0, 1]).all()

    assert df["future_hearing_gap_days"].notna().all()

    print(
        f"{name}: {len(df)} snapshots, "
        f"{df['filing_no'].nunique()} cases"
    )

    print(
        df["future_prolonged_delay"]
        .value_counts()
        .sort_index()
        .to_string()
    )


def main():
    snapshots = pd.read_csv(SNAPSHOTS_PATH)
    hearings = pd.read_csv(HEARINGS_PATH)

    df = build_target(snapshots, hearings)

    train, validation, test = strict_temporal_case_split(
        df,
        train_ratio=0.70,
        validation_ratio=0.15,
    )

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    train.to_csv(OUTPUT_DIR / "train.csv", index=False)
    validation.to_csv(
        OUTPUT_DIR / "validation.csv",
        index=False,
    )
    test.to_csv(OUTPUT_DIR / "test.csv", index=False)

    print("\nHEARING DELAY DATASET")
    print("=" * 50)
    print(f"Threshold: {DELAY_THRESHOLD_DAYS} days")
    print(f"Total eligible snapshots: {len(df)}")
    print(f"Total cases: {df['filing_no'].nunique()}")

    print("\nSPLITS")
    print("-" * 50)

    verify_dataset(train, "TRAIN")
    verify_dataset(validation, "VALIDATION")
    verify_dataset(test, "TEST")

    train_cases = set(train["filing_no"])
    validation_cases = set(validation["filing_no"])
    test_cases = set(test["filing_no"])

    assert not train_cases & validation_cases
    assert not train_cases & test_cases
    assert not validation_cases & test_cases

    print("\nCASE OVERLAP: 0")
    print("DATASET CREATED SUCCESSFULLY")


if __name__ == "__main__":
    main()