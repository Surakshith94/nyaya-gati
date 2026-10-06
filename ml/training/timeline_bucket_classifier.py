from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    f1_score,
)
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.utils import compute_sample_weight

from ml.features.timeline_buckets import add_duration_bucket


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


def build_bucket_classifier():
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

    model = RandomForestClassifier(
        n_estimators=300,
        random_state=42,
        n_jobs=-1,
        max_features="sqrt",
        class_weight=None,
    )

    return Pipeline(
        [
            ("preprocessor", preprocessor),
            ("classifier", model),
        ]
    )


def train_bucket_classifier(train_df, validation_df):
    train = add_duration_bucket(train_df)
    validation = add_duration_bucket(validation_df)

    X_train = train[FEATURE_COLUMNS]
    y_train = train["duration_bucket"].astype(str)

    X_validation = validation[FEATURE_COLUMNS]
    y_validation = validation["duration_bucket"].astype(str)

    model = build_bucket_classifier()
    sample_weights = compute_sample_weight(
        class_weight="balanced",
        y=y_train,
    )

    model.fit(
        X_train,
        y_train,
        classifier__sample_weight=sample_weights,
    )

    predictions = model.predict(X_validation)

    metrics = {
        "accuracy": accuracy_score(
            y_validation,
            predictions,
        ),
        "balanced_accuracy": balanced_accuracy_score(
            y_validation,
            predictions,
        ),
        "macro_f1": f1_score(
            y_validation,
            predictions,
            average="macro",
            zero_division=0,
        ),
    }

    return model, metrics, predictions, y_validation