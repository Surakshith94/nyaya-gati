import joblib
import pandas as pd

from pathlib import Path
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict


MODEL_PATH = Path(
    "ml/models/classification/xgboost_leakage_safe.joblib"
)

TRAIN_PATH = Path(
    "data/processed/classification/leakage_safe_splits/train.parquet"
)


def main():
    model = joblib.load(MODEL_PATH)
    train = pd.read_parquet(TRAIN_PATH)

    X = train["masked_text"]
    y = train["label"]

    cv = StratifiedKFold(
        n_splits=5,
        shuffle=True,
        random_state=42,
    )

    predictions = cross_val_predict(
        model,
        X,
        y,
        cv=cv,
        method="predict",
        n_jobs=1,
    )

    probabilities = cross_val_predict(
        model,
        X,
        y,
        cv=cv,
        method="predict_proba",
        n_jobs=1,
    )[:, 1]

    print("LEAKAGE-SAFE XGBOOST 5-FOLD CROSS-VALIDATION")
    print()

    print(
        "Accuracy:",
        round(accuracy_score(y, predictions), 4),
    )

    print(
        "Precision:",
        round(
            precision_score(y, predictions, zero_division=0),
            4,
        ),
    )

    print(
        "Recall:",
        round(
            recall_score(y, predictions, zero_division=0),
            4,
        ),
    )

    print(
        "F1:",
        round(
            f1_score(y, predictions, zero_division=0),
            4,
        ),
    )

    print(
        "ROC-AUC:",
        round(
            roc_auc_score(y, probabilities),
            4,
        ),
    )

    print()
    print("CONFUSION MATRIX")

    from sklearn.metrics import confusion_matrix

    print(confusion_matrix(y, predictions))


if __name__ == "__main__":
    main()