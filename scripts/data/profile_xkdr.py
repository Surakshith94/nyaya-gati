from pathlib import Path

import pandas as pd


DATA_DIR = Path("data/raw/xkdr")


def profile(path: Path) -> None:
    df = pd.read_csv(path)

    print("\n" + "=" * 80)
    print(path.name)
    print("=" * 80)

    print(f"Rows: {len(df):,}")
    print(f"Columns: {len(df.columns)}")

    print("\nColumn summary:")

    for column in df.columns:
        series = df[column]

        print(f"\n[{column}]")
        print(f"  dtype: {series.dtype}")
        print(f"  non-null: {series.notna().sum():,}")
        print(f"  missing: {series.isna().sum():,}")
        print(f"  unique: {series.nunique(dropna=True):,}")

        if series.dtype == "object":
            values = series.dropna().astype(str).value_counts().head(10)

            if not values.empty:
                print("  top values:")

                for value, count in values.items():
                    print(f"    {value!r}: {count:,}")


def main() -> None:
    for path in sorted(DATA_DIR.glob("*.csv")):
        profile(path)


if __name__ == "__main__":
    main()