from pathlib import Path

import pandas as pd


DATA_DIR = Path("data/raw/xkdr")


def inspect_file(path: Path) -> None:
    print("\n" + "=" * 80)
    print(f"FILE: {path.name}")
    print("=" * 80)

    df = pd.read_csv(path)

    print(f"\nRows: {len(df):,}")
    print(f"Columns: {len(df.columns)}")

    print("\nColumns:")
    for column in df.columns:
        print(f"  - {column}")

    print("\nData types:")
    print(df.dtypes.to_string())

    print("\nFirst 3 rows:")
    print(df.head(3).to_string())

    print("\nMissing values:")
    missing = df.isna().sum()
    missing = missing[missing > 0]

    if len(missing):
        print(missing.to_string())
    else:
        print("  No missing values")

    print("\nDuplicate rows:")
    print(f"  {df.duplicated().sum():,}")

    print("\n")


def main() -> None:
    files = sorted(DATA_DIR.glob("*.csv"))

    if not files:
        raise FileNotFoundError(
            f"No CSV files found in {DATA_DIR}"
        )

    print(f"Found {len(files)} CSV files.")

    for path in files:
        inspect_file(path)


if __name__ == "__main__":
    main()