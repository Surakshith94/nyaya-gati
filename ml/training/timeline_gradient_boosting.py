from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
import numpy as np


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

FEATURE_COLUMNS = CATEGORICAL_FEATURES + NUMERIC_FEATURES


def build_model(loss="huber"):
    preprocessor = ColumnTransformer(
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

    regressor = GradientBoostingRegressor(
        n_estimators=200,
        learning_rate=0.05,
        max_depth=3,
        random_state=42,
        loss=loss,
    )

    return Pipeline(
        [
            ("preprocessor", preprocessor),
            ("regressor", regressor),
        ]
    )


def train_model(train_df, validation_df,loss="huber"):
    X_train = train_df[FEATURE_COLUMNS]
    y_train = train_df["target_actual_case_duration_days"]

    X_validation = validation_df[FEATURE_COLUMNS]
    y_validation = validation_df["target_actual_case_duration_days"]

    model = build_model(loss=loss)

    model.fit(X_train, y_train)

    predictions = model.predict(X_validation)

    metrics = {
        "mae": mean_absolute_error(
            y_validation,
            predictions,
        ),
        "rmse": np.sqrt(
            mean_squared_error(
                y_validation,
                predictions,
            )
        ),
        "r2": r2_score(
            y_validation,
            predictions,
        ),
    }

    return model, metrics