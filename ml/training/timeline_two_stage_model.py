import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import (
    accuracy_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]


CATEGORICAL_FEATURES = [
    "case_type",
    "case_category",
    "case_nature",
]


NUMERIC_FEATURES = [
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]


def build_preprocessor():
    return ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                CATEGORICAL_FEATURES,
            ),
            (
                "numeric",
                "passthrough",
                NUMERIC_FEATURES,
            ),
        ]
    )


def train_two_stage_model(train_df, validation_df):
    train = train_df.copy()
    validation = validation_df.copy()

    train["remaining_duration_days"] = (
        train["target_actual_case_duration_days"]
        - train["case_age_days"]
    )

    validation["remaining_duration_days"] = (
        validation["target_actual_case_duration_days"]
        - validation["case_age_days"]
    )

    train["has_remaining"] = (
        train["remaining_duration_days"] > 0
    ).astype(int)

    validation["has_remaining"] = (
        validation["remaining_duration_days"] > 0
    ).astype(int)

    classifier = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=300,
                    random_state=42,
                    n_jobs=-1,
                    max_features="sqrt",
                ),
            ),
        ]
    )

    classifier.fit(
        train[FEATURE_COLUMNS],
        train["has_remaining"],
    )

    positive_train = train[train["remaining_duration_days"] > 0].copy()

    regressor = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=300,
                    random_state=42,
                    n_jobs=-1,
                    max_features="sqrt",
                ),
            ),
        ]
    )

    regressor.fit(
        positive_train[FEATURE_COLUMNS],
        positive_train["remaining_duration_days"],
    )

    classifier_prediction = classifier.predict(
        validation[FEATURE_COLUMNS]
    )

    regression_prediction = regressor.predict(
        validation[FEATURE_COLUMNS]
    )

    predictions = regression_prediction.copy()
    predictions[classifier_prediction == 0] = 0

    actual = validation["remaining_duration_days"].values

    metrics = {
        "classifier_accuracy": accuracy_score(
            validation["has_remaining"],
            classifier_prediction,
        ),
        "mae": mean_absolute_error(
            actual,
            predictions,
        ),
        "rmse": mean_squared_error(
            actual,
            predictions,
        ) ** 0.5,
        "r2": r2_score(
            actual,
            predictions,
        ),
    }

    return classifier, regressor, metrics, predictions