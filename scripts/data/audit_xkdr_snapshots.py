from pathlib import Path

import pandas as pd


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr"


def audit_dataset(name: str) -> None:
    path = DATA_DIR / f"xkdr_{name}_hearing_snapshots.csv"

    df = pd.read_csv(path)

    df["snapshot_date"] = pd.to_datetime(
        df["snapshot_date"],
        errors="coerce",
    )

    print(f"\n{'=' * 60}")
    print(name.upper())
    print(f"{'=' * 60}")

    print(f"Rows: {len(df):,}")
    print(f"Unique cases: {df['filing_no'].nunique():,}")

    print("\nMissing values:")
    print(df.isna().sum())

    print("\nDuplicate rows:")
    print(df.duplicated().sum())

    print("\nInvalid case age:")
    print((df["case_age_days"] < 0).sum())

    print("\nInvalid hearing count:")
    print((df["hearing_count_so_far"] < 1).sum())

    print("\nInvalid days since hearing:")
    print((df["days_since_last_hearing"] < 0).sum())

    print("\nInvalid target:")
    print((df["actual_case_duration_days"] < 0).sum())

    print("\nSnapshot dates:")
    print(f"Min: {df['snapshot_date'].min()}")
    print(f"Max: {df['snapshot_date'].max()}")

    print("\nTarget duration:")
    print(f"Min: {df['actual_case_duration_days'].min()}")
    print(f"Max: {df['actual_case_duration_days'].max()}")

    # Check that hearing count starts at 1 for every case.
    first_counts = (
        df.sort_values(
            ["filing_no", "snapshot_date"]
        )
        .groupby("filing_no")["hearing_count_so_far"]
        .first()
    )

    print("\nCases whose first snapshot does not have hearing_count_so_far = 1:")
    print((first_counts != 1).sum())

    # Check monotonic hearing counts within each case.
    invalid_sequences = 0

    for _, group in df.groupby("filing_no"):
        counts = group.sort_values(
            "snapshot_date"
        )["hearing_count_so_far"]

        if not counts.is_monotonic_increasing:
            invalid_sequences += 1

    print("\nCases with non-monotonic hearing counts:")
    print(invalid_sequences)


def main() -> None:
    audit_dataset("bhc")
    audit_dataset("ncltm")


if __name__ == "__main__":
    main()