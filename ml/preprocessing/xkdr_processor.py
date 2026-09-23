from pathlib import Path

import pandas as pd


RAW_DIR = Path("data/raw/xkdr")
PROCESSED_DIR = Path("data/processed/xkdr")


def load_data(matters_file: str, hearings_file: str):
    matters = pd.read_csv(RAW_DIR / matters_file)
    hearings = pd.read_csv(RAW_DIR / hearings_file)

    matters["filing_no"] = matters["filing_no"].astype(str)
    hearings["filing_no"] = hearings["filing_no"].astype(str)

    for column in ["filing_date", "disposal_date", "updated_on"]:
        if column in matters:
            matters[column] = pd.to_datetime(
                matters[column],
                errors="coerce",
            )

    hearings["hearing_date"] = pd.to_datetime(
        hearings["hearing_date"],
        errors="coerce",
    )

    return matters, hearings


def build_hearing_features(
    matters: pd.DataFrame,
    hearings: pd.DataFrame,
) -> pd.DataFrame:

    # Preserve the original hearing records while removing only
    # exact duplicate rows from the processed representation.
    hearings = hearings.drop_duplicates().copy()

    hearing_features = (
        hearings.groupby("filing_no")
        .agg(
            hearing_count=("hearing_date", "count"),
            first_hearing_date=("hearing_date", "min"),
            last_hearing_date=("hearing_date", "max"),
        )
        .reset_index()
    )

    result = matters.merge(
        hearing_features,
        on="filing_no",
        how="left",
    )

    result["hearing_count"] = (
        result["hearing_count"]
        .fillna(0)
        .astype(int)
    )

    result["has_hearings"] = result["hearing_count"] > 0

    result["case_duration_days"] = (
        result["disposal_date"] - result["filing_date"]
    ).dt.days

    result["days_to_first_hearing"] = (
        result["first_hearing_date"] - result["filing_date"]
    ).dt.days

    result["hearing_span_days"] = (
        result["last_hearing_date"]
        - result["first_hearing_date"]
    ).dt.days

    result["days_since_last_hearing"] = (
        result["updated_on"] - result["last_hearing_date"]
    ).dt.days

    # Data-quality flags.
    result["hearing_before_filing_flag"] = False
    result["hearing_after_disposal_flag"] = False

    valid_filing = result["filing_date"].notna()
    valid_first_hearing = result["first_hearing_date"].notna()

    result.loc[
        valid_filing & valid_first_hearing,
        "hearing_before_filing_flag",
    ] = (
        result.loc[
            valid_filing & valid_first_hearing,
            "first_hearing_date",
        ]
        < result.loc[
            valid_filing & valid_first_hearing,
            "filing_date",
        ]
    )

    valid_disposal = result["disposal_date"].notna()
    valid_last_hearing = result["last_hearing_date"].notna()

    result.loc[
        valid_disposal & valid_last_hearing,
        "hearing_after_disposal_flag",
    ] = (
        result.loc[
            valid_disposal & valid_last_hearing,
            "last_hearing_date",
        ]
        > result.loc[
            valid_disposal & valid_last_hearing,
            "disposal_date",
        ]
    )

    return result


def process_dataset(
    name: str,
    matters_file: str,
    hearings_file: str,
) -> Path:

    matters, hearings = load_data(
        matters_file,
        hearings_file,
    )

    result = build_hearing_features(
        matters,
        hearings,
    )

    PROCESSED_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    output = PROCESSED_DIR / f"{name}_processed.csv"

    result.to_csv(
        output,
        index=False,
    )

    return output


def main():
    outputs = [
        process_dataset(
            "bhc",
            "xkdr_bhc_matters.csv",
            "xkdr_bhc_hearings.csv",
        ),
        process_dataset(
            "ncltm",
            "xkdr_ncltm_matters.csv",
            "xkdr_ncltm_hearings.csv",
        ),
    ]

    for output in outputs:
        print(f"Created: {output}")


if __name__ == "__main__":
    main()