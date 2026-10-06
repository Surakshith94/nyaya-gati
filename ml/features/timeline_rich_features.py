import pandas as pd


RICH_FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
    "hearing_frequency",
    "case_age_per_hearing",
]


def add_rich_timeline_features(df: pd.DataFrame) -> pd.DataFrame:
    result = df.copy()

    result["hearing_frequency"] = (
        result["hearing_count_so_far"]
        / result["case_age_days"].clip(lower=1)
    )

    result["case_age_per_hearing"] = (
        result["case_age_days"]
        / result["hearing_count_so_far"].clip(lower=1)
    )

    return result