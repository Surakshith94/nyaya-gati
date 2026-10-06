import pandas as pd


LIFECYCLE_FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
    "hearing_rate",
    "recent_activity_ratio",
    "age_hearing_interaction",
]


def add_lifecycle_features(df: pd.DataFrame) -> pd.DataFrame:
    result = df.copy()

    result["hearing_rate"] = (
        result["hearing_count_so_far"]
        / result["case_age_days"].clip(lower=1)
    )

    result["recent_activity_ratio"] = (
        1
        / (result["days_since_last_hearing"] + 1)
    )

    result["age_hearing_interaction"] = (
        result["case_age_days"]
        * result["hearing_count_so_far"]
    )

    return result