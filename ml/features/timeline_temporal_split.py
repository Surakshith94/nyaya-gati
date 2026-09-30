import pandas as pd


def temporal_case_split(
    df: pd.DataFrame,
    train_ratio: float = 0.70,
    validation_ratio: float = 0.15,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:

    if "filing_no" not in df.columns:
        raise ValueError("Missing required column: filing_no")

    if "snapshot_date" not in df.columns:
        raise ValueError("Missing required column: snapshot_date")

    if not 0 < train_ratio < 1:
        raise ValueError("train_ratio must be between 0 and 1")

    if not 0 < validation_ratio < 1:
        raise ValueError("validation_ratio must be between 0 and 1")

    if train_ratio + validation_ratio >= 1:
        raise ValueError(
            "train_ratio + validation_ratio must be less than 1"
        )

    data = df.copy()

    data["snapshot_date"] = pd.to_datetime(
        data["snapshot_date"],
        errors="coerce",
    )

    if data["snapshot_date"].isna().any():
        raise ValueError("snapshot_date contains invalid values")

    # Determine one chronological date per case.
    case_dates = (
        data.groupby("filing_no")["snapshot_date"]
        .min()
        .sort_values()
    )

    n_cases = len(case_dates)

    if n_cases < 3:
        raise ValueError(
            "At least 3 cases are required for temporal splitting"
        )

    train_end = int(n_cases * train_ratio)
    validation_end = int(
        n_cases * (train_ratio + validation_ratio)
    )

    train_cases = set(
        case_dates.iloc[:train_end].index
    )

    validation_cases = set(
        case_dates.iloc[train_end:validation_end].index
    )

    test_cases = set(
        case_dates.iloc[validation_end:].index
    )

    train = data[
        data["filing_no"].isin(train_cases)
    ].copy()

    validation = data[
        data["filing_no"].isin(validation_cases)
    ].copy()

    test = data[
        data["filing_no"].isin(test_cases)
    ].copy()

    return train, validation, test