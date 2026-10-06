import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from ml.features.timeline_remaining import (
    build_remaining_duration_target,
)
from ml.training.timeline_baseline import evaluate_model


FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]

TARGET_COLUMN = "remaining_duration_days"


def train_remaining_model(train_df, validation_df):
    train_df = build_remaining_duration_target(train_df)
    validation_df = build_remaining_duration_target(validation_df)

    categorical_features = [
        "case_type",
        "case_category",
        "case_nature",
    ]

    numeric_features = [
        "case_age_days",
        "hearing_count_so_far",
        "days_since_last_hearing",
        "has_hearings",
    ]

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                categorical_features,
            ),
            (
                "numeric",
                "passthrough",
                numeric_features,
            ),
        ]
    )

    model = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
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

    X_train = train_df[FEATURE_COLUMNS]
    y_train = train_df[TARGET_COLUMN]

    X_validation = validation_df[FEATURE_COLUMNS]
    y_validation = validation_df[TARGET_COLUMN]

    model.fit(X_train, y_train)

    predictions = model.predict(X_validation)

    metrics = evaluate_model(
        model,
        X_validation,
        y_validation,
    )

    return model, metrics, predictions