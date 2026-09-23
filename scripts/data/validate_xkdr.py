from pathlib import Path

import pandas as pd


DATA_DIR = Path("data/raw/xkdr")


def parse_dates(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    for column in columns:
        if column in df.columns:
            df[column] = pd.to_datetime(
                df[column],
                errors="coerce",
            )

    return df


def validate_dataset(
    name: str,
    matters_file: str,
    hearings_file: str,
) -> None:
    matters = pd.read_csv(DATA_DIR / matters_file)
    hearings = pd.read_csv(DATA_DIR / hearings_file)

    key = "filing_no"

    matters[key] = matters[key].astype(str)
    hearings[key] = hearings[key].astype(str)

    matters = parse_dates(
        matters,
        ["filing_date", "disposal_date", "updated_on"],
    )

    hearings = parse_dates(
        hearings,
        ["hearing_date"],
    )

    matter_ids = set(matters[key])
    hearing_ids = set(hearings[key])

    matched = matter_ids & hearing_ids
    unmatched_hearings = hearing_ids - matter_ids
    matters_without_hearings = matter_ids - hearing_ids

    hearing_counts = hearings.groupby(key).size()

    print("\n" + "=" * 80)
    print(name)
    print("=" * 80)

    print(f"Matters: {len(matters):,}")
    print(f"Hearings: {len(hearings):,}")

    print(f"\nMatters with hearings: {len(matched):,}")
    print(f"Matters without hearings: {len(matters_without_hearings):,}")
    print(f"Hearing records without matching matter: {len(unmatched_hearings):,}")

    print("\nHearings per matter:")
    print(f"  Mean:   {hearing_counts.mean():.2f}")
    print(f"  Median: {hearing_counts.median():.0f}")
    print(f"  Max:    {hearing_counts.max():,}")

    print("\nDate coverage:")

    print(
        f"  Filing dates:   "
        f"{matters['filing_date'].min()} → "
        f"{matters['filing_date'].max()}"
    )

    print(
        f"  Disposal dates: "
        f"{matters['disposal_date'].min()} → "
        f"{matters['disposal_date'].max()}"
    )

    print(
        f"  Hearing dates:  "
        f"{hearings['hearing_date'].min()} → "
        f"{hearings['hearing_date'].max()}"
    )

    invalid_hearing_dates = hearings["hearing_date"].isna().sum()

    print(f"\nInvalid/missing hearing dates: {invalid_hearing_dates:,}")

    merged = hearings.merge(
        matters[[key, "filing_date", "disposal_date"]],
        on=key,
        how="inner",
    )

    before_filing = (
        merged["hearing_date"] < merged["filing_date"]
    ).sum()

    after_disposal = (
        merged["disposal_date"].notna()
        & (merged["hearing_date"] > merged["disposal_date"])
    ).sum()

    print(f"Hearings before filing date: {before_filing:,}")
    print(f"Hearings after disposal date: {after_disposal:,}")

    print("\nCase status:")
    print(matters["case_status"].value_counts(dropna=False).to_string())

    print("\nCase typology:")
    print(
        matters["case_typology"]
        .value_counts()
        .head(20)
        .to_string()
    )

    print("\nCase category:")
    print(
        matters["case_category"]
        .value_counts()
        .to_string()
    )

    print("\nCase nature:")
    print(
        matters["case_nature"]
        .value_counts()
        .to_string()
    )


def main() -> None:
    validate_dataset(
        "Bombay High Court",
        "xkdr_bhc_matters.csv",
        "xkdr_bhc_hearings.csv",
    )

    validate_dataset(
        "NCLT Mumbai",
        "xkdr_ncltm_matters.csv",
        "xkdr_ncltm_hearings.csv",
    )


if __name__ == "__main__":
    main()
    