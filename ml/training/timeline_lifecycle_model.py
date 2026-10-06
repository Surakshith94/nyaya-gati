import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from ml.features.timeline_lifecycle_features import (
    add_lifecycle_features,
    LIFECYCLE_FEATURE_COLUMNS,
)
from ml.training.timeline_baseline import evaluate_model


TARGET_COLUMN = "target_actual_case_duration_days"


def train_lifecycle_model(train_df, validation_df):
    train_df = add_lifecycle_features(train_df)
    validation_df = add_lifecycle_features(validation_df)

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
        "hearing_rate",
        "recent_activity_ratio",
        "age_hearing_interaction",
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

    X_train = train_df[LIFECYCLE_FEATURE_COLUMNS]
    y_train = train_df[TARGET_COLUMN]

    X_validation = validation_df[LIFECYCLE_FEATURE_COLUMNS]
    y_validation = validation_df[TARGET_COLUMN]

    model.fit(X_train, y_train)

    metrics = evaluate_model(
        model,
        X_validation,
        y_validation,
    )

    return model, metrics