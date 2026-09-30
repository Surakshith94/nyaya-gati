from pathlib import Path

import pandas as pd

from ml.features.timeline_strict_split import (
    strict_temporal_case_split,
)


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr"


def inspect_split(
    name: str,
    original: pd.DataFrame,
    train: pd.DataFrame,
    validation: pd.DataFrame,
    test: pd.DataFrame,
) -> None:
    print(f"\n{'=' * 60}")
    print(name.upper())
    print(f"{'=' * 60}")

    print(f"Original snapshots: {len(original):,}")
    print(f"Original cases: {original['filing_no'].nunique():,}")

    for split_name, data in [
        ("TRAIN", train),
        ("VALIDATION", validation),
        ("TEST", test),
    ]:
        print(f"\n{split_name}")
        print(f"Snapshots: {len(data):,}")
        print(f"Cases: {data['filing_no'].nunique():,}")

        if not data.empty:
            print(
                f"Date range: "
                f"{data['snapshot_date'].min()} → "
                f"{data['snapshot_date'].max()}"
            )

    selected = pd.concat(
        [train, validation, test],
        ignore_index=True,
    )

    original_cases = set(original["filing_no"])
    selected_cases = set(selected["filing_no"])

    excluded_cases = original_cases - selected_cases

    print("\nCASE OVERLAP")
    train_cases = set(train["filing_no"])
    validation_cases = set(validation["filing_no"])
    test_cases = set(test["filing_no"])

    print(
        "Train ∩ Validation:",
        len(train_cases & validation_cases),
    )
    print(
        "Train ∩ Test:",
        len(train_cases & test_cases),
    )
    print(
        "Validation ∩ Test:",
        len(validation_cases & test_cases),
    )

    print("\nEXCLUDED")
    print(f"Boundary cases excluded: {len(excluded_cases):,}")
    print(
        f"Boundary snapshots excluded: "
        f"{len(original) - len(selected):,}"
    )

    print("\nSELECTED TOTALS")
    print(f"Snapshots preserved: {len(selected):,}")
    print(f"Cases preserved: {len(selected_cases):,}")


def process_dataset(name: str) -> None:
    path = DATA_DIR / f"xkdr_{name}_hearing_snapshots.csv"

    print(f"\nLoading: {path}")

    df = pd.read_csv(path)

    train, validation, test = strict_temporal_case_split(
        df,
        train_ratio=0.70,
        validation_ratio=0.15,
    )

    inspect_split(
        name,
        df,
        train,
        validation,
        test,
    )


def main() -> None:
    process_dataset("bhc")
    process_dataset("ncltm")


if __name__ == "__main__":
    main()