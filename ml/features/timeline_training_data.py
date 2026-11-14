import pandas as pd


FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
    "hearing_rate_per_100_days",
    "average_hearing_interval_days",
    "recent_hearing_interval_days",
    "hearing_count_per_100_days",
    "recent_interval_ratio",
    "hearing_interval_trend",
    "hearing_count_age_interaction",
]

TARGET_COLUMN = "actual_case_duration_days"


def build_timeline_training_data(
    snapshots: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.Series]:
    data = snapshots.copy()

    missing_features = [
        column
        for column in FEATURE_COLUMNS
        if column not in data.columns
    ]

    if missing_features:
        raise ValueError(
            f"Missing required feature columns: {missing_features}"
        )

    if TARGET_COLUMN not in data.columns:
        raise ValueError(
            f"Missing target column: {TARGET_COLUMN}"
        )

    X = data[FEATURE_COLUMNS].copy()
    y = data[TARGET_COLUMN].copy()

    return X, y