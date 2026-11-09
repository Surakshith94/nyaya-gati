import joblib
import pandas as pd

from pathlib import Path
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
)


MODEL_DIR = Path("ml/models/classification")
TEST_PATH = Path(
    "data/processed/classification/leakage_safe_splits/test.parquet"
)


MODELS = {
    "Logistic Regression": MODEL_DIR / "logistic_regression_leakage_safe.joblib",
    "SVM": MODEL_DIR / "svm_leakage_safe.joblib",
    "Random Forest": MODEL_DIR / "random_forest_leakage_safe.joblib",
    "XGBoost": MODEL_DIR / "xgboost_leakage_safe.joblib",
}


def evaluate_model(name, path, X, y):
    model = joblib.load(path)

    predictions = model.predict(X)
    probabilities = model.predict_proba(X)[:, 1]

    return {
        "Model": name,
        "Accuracy": accuracy_score(y, predictions),
        "Precision": precision_score(
            y, predictions, zero_division=0
        ),
        "Recall": recall_score(
            y, predictions, zero_division=0
        ),
        "F1": f1_score(
            y, predictions, zero_division=0
        ),
        "ROC-AUC": roc_auc_score(
            y, probabilities
        ),
    }


def main():
    test = pd.read_parquet(TEST_PATH)

    X = test["masked_text"]
    y = test["label"]

    results = []

    for name, path in MODELS.items():
        results.append(
            evaluate_model(
                name,
                path,
                X,
                y,
            )
        )

    results = pd.DataFrame(results)

    numeric_columns = [
        "Accuracy",
        "Precision",
        "Recall",
        "F1",
        "ROC-AUC",
    ]

    results[numeric_columns] = results[numeric_columns].round(4)

    print("LEAKAGE-SAFE MODEL COMPARISON")
    print()
    print(
        results.to_string(index=False)
    )

    print()
    print("RANKING BY F1")
    print(
        results
        .sort_values("F1", ascending=False)
        .to_string(index=False)
    )


if __name__ == "__main__":
    main()