from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.preprocessing import OneHotEncoder


DATA_DIR = Path("data/processed/xkdr/hearing_delay")
MODEL_DIR = Path("ml/models/hearing_delay")

FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]

CATEGORICAL_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
]

NUMERIC_COLUMNS = [
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]

TARGET = "future_prolonged_delay"


def evaluate(model, x, y, name):
    predictions = model.predict(x)
    probabilities = model.predict_proba(x)[:, 1]

    print(f"\n{name}")
    print("=" * 50)

    print(f"Accuracy:  {accuracy_score(y, predictions):.4f}")
    print(f"Precision: {precision_score(y, predictions, zero_division=0):.4f}")
    print(f"Recall:    {recall_score(y, predictions, zero_division=0):.4f}")
    print(f"F1:        {f1_score(y, predictions, zero_division=0):.4f}")

    if y.nunique() == 2:
        print(f"ROC-AUC:   {roc_auc_score(y, probabilities):.4f}")

    print("\nConfusion matrix:")
    print(confusion_matrix(y, predictions))

    print("\nClassification report:")
    print(
        classification_report(
            y,
            predictions,
            zero_division=0,
        )
    )


def main():
    train = pd.read_csv(DATA_DIR / "train.csv")
    validation = pd.read_csv(DATA_DIR / "validation.csv")

    x_train = train[FEATURE_COLUMNS]
    y_train = train[TARGET]

    x_validation = validation[FEATURE_COLUMNS]
    y_validation = validation[TARGET]

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(
                    handle_unknown="ignore"
                ),
                CATEGORICAL_COLUMNS,
            ),
            (
                "numeric",
                "passthrough",
                NUMERIC_COLUMNS,
            ),
        ]
    )

    model = RandomForestClassifier(
        n_estimators=300,
        random_state=42,
        class_weight="balanced",
        n_jobs=-1,
    )

    from sklearn.pipeline import Pipeline

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("model", model),
        ]
    )

    print("TRAINING HEARING-DELAY RANDOM FOREST")
    print("=" * 50)

    pipeline.fit(x_train, y_train)

    print(f"Training samples: {len(train)}")
    print(f"Validation samples: {len(validation)}")

    evaluate(
        pipeline,
        x_train,
        y_train,
        "TRAINING RESULTS",
    )

    evaluate(
        pipeline,
        x_validation,
        y_validation,
        "VALIDATION RESULTS",
    )

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    model_path = MODEL_DIR / "random_forest_60day.joblib"

    joblib.dump(pipeline, model_path)

    print(f"\nMODEL SAVED: {model_path}")


if __name__ == "__main__":
    main()