from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from ml.features.timeline_rich_features import add_rich_timeline_features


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

TARGET_COLUMN = "target_actual_case_duration_days"


def build_model() -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(
                    handle_unknown="ignore"
                ),
                CATEGORICAL_FEATURES,
            ),
            (
                "numeric",
                "passthrough",
                NUMERIC_FEATURES,
            ),
        ]
    )

    model = RandomForestRegressor(
        n_estimators=300,
        random_state=42,
        n_jobs=-1,
        max_features="sqrt",
    )

    return Pipeline([
        ("preprocessor", preprocessor),
        ("model", model),
    ])


def evaluate_model(
    model: Pipeline,
    X: pd.DataFrame,
    y: pd.Series,
) -> dict[str, float]:

    predictions = model.predict(X)

    return {
        "mae": mean_absolute_error(
            y,
            predictions,
        ),
        "rmse": mean_squared_error(
            y,
            predictions,
        ) ** 0.5,
        "r2": r2_score(
            y,
            predictions,
        ),
    }


def train_baseline(
    train_df: pd.DataFrame,
    validation_df: pd.DataFrame,
) -> tuple[Pipeline, dict[str, float]]:

    X_train = train_df.drop(
        columns=[TARGET_COLUMN]
    )
    y_train = train_df[TARGET_COLUMN]

    X_validation = validation_df.drop(
        columns=[TARGET_COLUMN]
    )
    y_validation = validation_df[TARGET_COLUMN]

    model = build_model()

    model.fit(
        X_train,
        y_train,
    )

    metrics = evaluate_model(
        model,
        X_validation,
        y_validation,
    )

    return model, metrics


def save_model(
    model: Pipeline,
    path: Path,
) -> None:

    path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    joblib.dump(
        model,
        path,
    )

def train_rich_baseline(train_df, validation_df):
    train_df = add_rich_timeline_features(train_df)
    validation_df = add_rich_timeline_features(validation_df)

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
        "hearing_frequency",
        "case_age_per_hearing",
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

    X_train = train_df[RICH_FEATURE_COLUMNS]
    y_train = train_df[TARGET_COLUMN]

    X_validation = validation_df[RICH_FEATURE_COLUMNS]
    y_validation = validation_df[TARGET_COLUMN]

    model.fit(X_train, y_train)

    predictions = model.predict(X_validation)

    metrics = evaluate_model(
        model,
        X_validation,
        y_validation,
    )

    return model, metrics