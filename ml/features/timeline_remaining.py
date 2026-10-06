import pandas as pd


def build_remaining_duration_target(df: pd.DataFrame) -> pd.DataFrame:
    result = df.copy()

    if "actual_case_duration_days" in result.columns:
        result["remaining_duration_days"] = (
            result["actual_case_duration_days"]
            - result["case_age_days"]
        )

    elif "target_actual_case_duration_days" in result.columns:
        result["remaining_duration_days"] = (
            result["target_actual_case_duration_days"]
            - result["case_age_days"]
        )

    else:
        raise ValueError(
            "Expected actual_case_duration_days or "
            "target_actual_case_duration_days"
        )

    result["remaining_duration_days"] = (
        result["remaining_duration_days"].clip(lower=0)
    )

    return result