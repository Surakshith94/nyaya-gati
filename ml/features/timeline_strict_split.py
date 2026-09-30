import pandas as pd


def strict_temporal_case_split(
    df: pd.DataFrame,
    train_ratio: float = 0.70,
    validation_ratio: float = 0.15,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:

    required = {"filing_no", "snapshot_date"}

    missing = required - set(df.columns)

    if missing:
        raise ValueError(
            f"Missing required columns: {sorted(missing)}"
        )

    if not 0 < train_ratio < 1:
        raise ValueError("train_ratio must be between 0 and 1")

    if not 0 < validation_ratio < 1:
        raise ValueError(
            "validation_ratio must be between 0 and 1"
        )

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
        raise ValueError(
            "snapshot_date contains invalid values"
        )

    # Find the complete historical range.
    min_date = data["snapshot_date"].min()
    max_date = data["snapshot_date"].max()

    total_days = (max_date - min_date).days

    if total_days < 3:
        raise ValueError(
            "Insufficient temporal range for splitting"
        )

    train_end = min_date + pd.Timedelta(
        days=total_days * train_ratio
    )

    validation_end = min_date + pd.Timedelta(
        days=total_days * (
            train_ratio + validation_ratio
        )
    )

    # Determine each case's complete snapshot interval.
    case_ranges = (
        data.groupby("filing_no")["snapshot_date"]
        .agg(["min", "max"])
    )

    train_cases = case_ranges[
        case_ranges["max"] <= train_end
    ].index

    validation_cases = case_ranges[
        (case_ranges["min"] > train_end)
        & (case_ranges["max"] <= validation_end)
    ].index

    test_cases = case_ranges[
        case_ranges["min"] > validation_end
    ].index

    train_cases = set(train_cases)
    validation_cases = set(validation_cases)
    test_cases = set(test_cases)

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