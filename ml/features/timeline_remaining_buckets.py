import pandas as pd


REMAINING_BUCKET_LABELS = [
    "0_30",
    "31_90",
    "91_180",
    "181_365",
    "365_plus",
]


def add_remaining_duration_target(
    df: pd.DataFrame,
    duration_column: str = "target_actual_case_duration_days",
    age_column: str = "case_age_days",
) -> pd.DataFrame:
    result = df.copy()

    result["remaining_duration_days"] = (
        result[duration_column] - result[age_column]
    ).clip(lower=0)

    return result


def add_remaining_duration_bucket(
    df: pd.DataFrame,
    remaining_column: str = "remaining_duration_days",
) -> pd.DataFrame:
    result = df.copy()

    result["remaining_duration_bucket"] = pd.cut(
        result[remaining_column],
        bins=[
            -1,
            30,
            90,
            180,
            365,
            float("inf"),
        ],
        labels=REMAINING_BUCKET_LABELS,
    )

    return result