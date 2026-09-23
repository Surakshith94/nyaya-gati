import pandas as pd


def build_timeline_training_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Build historical timeline training records.

    Only disposed cases are eligible because their actual outcome
    is known.
    """

    data = df.copy()

    data["filing_date"] = pd.to_datetime(
        data["filing_date"],
        errors="coerce",
    )

    data["disposal_date"] = pd.to_datetime(
        data["disposal_date"],
        errors="coerce",
    )

    data = data[
        data["filing_date"].notna()
        & data["disposal_date"].notna()
    ].copy()

    # Historical observed target.
    data["actual_case_duration_days"] = (
        data["disposal_date"] - data["filing_date"]
    ).dt.days

    # Invalid durations should never become training examples.
    data = data[
        data["actual_case_duration_days"] >= 0
    ].copy()

    return data