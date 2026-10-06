from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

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

TARGET_COLUMN = "target_actual_case_duration_days"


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


def train_log_baseline(train_df, validation_df):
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
    y_train = np.log1p(train_df[TARGET_COLUMN])

    X_validation = validation_df[FEATURE_COLUMNS]
    y_validation = validation_df[TARGET_COLUMN]

    model.fit(X_train, y_train)

    log_predictions = model.predict(X_validation)
    predictions = np.maximum(
        0,
        np.expm1(log_predictions),
    )

    metrics = evaluate_model(
        model,
        X_validation,
        y_validation,
    )

    return model, metrics