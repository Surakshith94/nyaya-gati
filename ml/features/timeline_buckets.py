import pandas as pd


BUCKET_LABELS = [
    "0_30",
    "31_90",
    "91_180",
    "181_365",
    "365_plus",
]


def add_duration_bucket(
    df: pd.DataFrame,
    target_column: str = "target_actual_case_duration_days",
) -> pd.DataFrame:
    result = df.copy()

    result["duration_bucket"] = pd.cut(
        result[target_column],
        bins=[
            -1,
            30,
            90,
            180,
            365,
            float("inf"),
        ],
        labels=BUCKET_LABELS,
    )

    return result