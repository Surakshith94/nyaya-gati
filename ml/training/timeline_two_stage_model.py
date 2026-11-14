import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import (
    accuracy_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.model_selection import StratifiedKFold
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
    "hearing_rate_per_100_days",
    "average_hearing_interval_days",
    "recent_hearing_interval_days",
    "hearing_count_per_100_days",
    "recent_interval_ratio",
    "hearing_interval_trend",
    "hearing_count_age_interaction",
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
    "hearing_rate_per_100_days",
    "average_hearing_interval_days",
    "recent_hearing_interval_days",
    "hearing_count_per_100_days",
    "recent_interval_ratio",
    "hearing_interval_trend",
    "hearing_count_age_interaction",
]


REMAINING_HEARING_BUCKETS = [
    "0",
    "1_2",
    "3_5",
    "6_10",
    "11_plus",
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


def build_classifier():
    return Pipeline(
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


def build_regressor():
    return Pipeline(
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


def _build_oof_stage1_predictions(train):
    """Generate leakage-safe Stage-1 predictions for training Stage 2."""
    X = train[FEATURE_COLUMNS]
    y = train["remaining_hearings_bucket"].astype(str)

    oof_predictions = np.empty(len(train), dtype=object)

    class_counts = y.value_counts()
    n_splits = min(5, int(class_counts.min()))

    if n_splits < 2:
        raise ValueError(
            "Not enough samples per remaining-hearing bucket "
            "to generate out-of-fold Stage-1 predictions."
        )

    splitter = StratifiedKFold(
        n_splits=n_splits,
        shuffle=True,
        random_state=42,
    )

    for train_indices, validation_indices in splitter.split(X, y):
        fold_classifier = build_classifier()

        fold_y = y.iloc[train_indices]

        fold_classifier.fit(
            X.iloc[train_indices],
            fold_y,
        )

        oof_predictions[validation_indices] = (
            fold_classifier.predict(
                X.iloc[validation_indices]
            )
        )

    return oof_predictions


def train_two_stage_model(train_df, validation_df):
    train = train_df.copy()
    validation = validation_df.copy()

    train["remaining_hearings_bucket"] = (
        train["remaining_hearings_bucket"].astype(str)
    )

    validation["remaining_hearings_bucket"] = (
        validation["remaining_hearings_bucket"].astype(str)
    )

    required_columns = [
        *FEATURE_COLUMNS,
        "remaining_hearings_bucket",
        "target_actual_case_duration_days",
    ]

    missing_train = [
        column
        for column in required_columns
        if column not in train.columns
    ]

    missing_validation = [
        column
        for column in required_columns
        if column not in validation.columns
    ]

    if missing_train:
        raise ValueError(
            f"Training data missing required columns: {missing_train}"
        )

    if missing_validation:
        raise ValueError(
            "Validation data missing required columns: "
            f"{missing_validation}"
        )

    train["remaining_duration_days"] = (
        train["target_actual_case_duration_days"]
        - train["case_age_days"]
    ).clip(lower=0)

    validation["remaining_duration_days"] = (
        validation["target_actual_case_duration_days"]
        - validation["case_age_days"]
    ).clip(lower=0)

    # ---------------------------------------------------------
    # Stage 1: remaining-hearing-count bucket classifier
    # ---------------------------------------------------------
    classifier = build_classifier()

    stage1_y = train["remaining_hearings_bucket"]

    classifier.fit(
        train[FEATURE_COLUMNS],
        stage1_y,
    )

    # ---------------------------------------------------------
    # Generate OOF Stage-1 predictions.
    #
    # Stage 2 is trained using what Stage 1 would have predicted,
    # rather than the true bucket, avoiding target leakage.
    # ---------------------------------------------------------
    train["stage1_predicted_bucket"] = (
        _build_oof_stage1_predictions(train)
    )

    # ---------------------------------------------------------
    # Stage 2: bucket-conditioned remaining-duration regressors
    # ---------------------------------------------------------
    regressors = {}

    for bucket in REMAINING_HEARING_BUCKETS:
        bucket_train = train[
            (train["stage1_predicted_bucket"] == bucket)
            & (train["remaining_duration_days"] > 0)
        ].copy()

        if bucket_train.empty:
            continue

        regressors[bucket] = build_regressor()

        regressors[bucket].fit(
            bucket_train[FEATURE_COLUMNS],
            bucket_train["remaining_duration_days"],
        )

    # ---------------------------------------------------------
    # Validation inference
    # ---------------------------------------------------------
    classifier_prediction = classifier.predict(
        validation[FEATURE_COLUMNS]
    )

    predictions = np.zeros(
        len(validation),
        dtype=float,
    )

    for bucket in REMAINING_HEARING_BUCKETS:
        if bucket == "0" or bucket not in regressors:
            continue

        mask = classifier_prediction == bucket

        if not mask.any():
            continue

        predictions[mask] = regressors[bucket].predict(
            validation.loc[mask, FEATURE_COLUMNS]
        )

    actual = validation["remaining_duration_days"].values

    metrics = {
        "classifier_accuracy": accuracy_score(
            validation["remaining_hearings_bucket"],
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

    return classifier, regressors, metrics, predictions