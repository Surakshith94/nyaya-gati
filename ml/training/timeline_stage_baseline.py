import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


AGE_BUCKETS = [0, 30, 60, 90, 180, 365, float("inf")]


def add_remaining_target(df):
    result = df.copy()

    result["remaining_duration_days"] = (
        result["target_actual_case_duration_days"]
        - result["case_age_days"]
    ).clip(lower=0)

    return result


def get_age_bucket(age):
    for i in range(len(AGE_BUCKETS) - 1):
        if AGE_BUCKETS[i] < age <= AGE_BUCKETS[i + 1]:
            return i

    return 0


def train_stage_baseline(train_df):
    train = add_remaining_target(train_df)

    train["age_bucket"] = train["case_age_days"].apply(get_age_bucket)

    stage_medians = (
        train.groupby("age_bucket")["remaining_duration_days"]
        .median()
        .to_dict()
    )

    return stage_medians


def predict_stage_baseline(validation_df, stage_medians):
    validation = add_remaining_target(validation_df)

    validation["age_bucket"] = validation["case_age_days"].apply(
        get_age_bucket
    )

    predictions = validation["age_bucket"].map(stage_medians)

    return validation["remaining_duration_days"].values, predictions.values


def evaluate_stage_baseline(train_df, validation_df):
    stage_medians = train_stage_baseline(train_df)

    actual, predictions = predict_stage_baseline(
        validation_df,
        stage_medians,
    )

    metrics = {
        "mae": mean_absolute_error(actual, predictions),
        "rmse": mean_squared_error(actual, predictions) ** 0.5,
        "r2": r2_score(actual, predictions),
    }

    return stage_medians, metrics, predictions