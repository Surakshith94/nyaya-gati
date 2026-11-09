import joblib
import pandas as pd

from pathlib import Path

from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)
from xgboost import XGBClassifier


SPLIT_DIR = Path(
    "data/processed/classification/leakage_safe_splits"
)

MODEL_PATH = Path(
    "ml/models/classification/xgboost_leakage_safe.joblib"
)


def evaluate(model, df, name):
    X = df["masked_text"]
    y = df["label"]

    predictions = model.predict(X)
    probabilities = model.predict_proba(X)[:, 1]

    print(name)
    print(
        "Accuracy:",
        round(accuracy_score(y, predictions), 4)
    )
    print(
        "Precision:",
        round(
            precision_score(
                y,
                predictions,
                zero_division=0,
            ),
            4,
        )
    )
    print(
        "Recall:",
        round(
            recall_score(
                y,
                predictions,
                zero_division=0,
            ),
            4,
        )
    )
    print(
        "F1:",
        round(
            f1_score(
                y,
                predictions,
                zero_division=0,
            ),
            4,
        )
    )
    print(
        "ROC-AUC:",
        round(
            roc_auc_score(y, probabilities),
            4,
        )
    )

    print("Confusion matrix:")
    print(confusion_matrix(y, predictions))
    print()


def main():
    train = pd.read_parquet(
        SPLIT_DIR / "train.parquet"
    )

    validation = pd.read_parquet(
        SPLIT_DIR / "validation.parquet"
    )

    test = pd.read_parquet(
        SPLIT_DIR / "test.parquet"
    )

    print("LEAKAGE-SAFE XGBOOST")
    print()

    print("TRAIN:", len(train))
    print("VALIDATION:", len(validation))
    print("TEST:", len(test))
    print()

    model = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    lowercase=True,
                    strip_accents="unicode",
                    ngram_range=(1, 2),
                    min_df=2,
                    max_df=0.95,
                    sublinear_tf=True,
                    max_features=50000,
                ),
            ),
              (
                  "classifier",
                  XGBClassifier(
                      n_estimators=300,
                      max_depth=4,
                      learning_rate=0.05,
                      subsample=0.9,
                      colsample_bytree=0.8,
                      objective="binary:logistic",
                      eval_metric="logloss",
                      random_state=42,
                      n_jobs=-1,
                  ),
              ),
        ]
    )

    model.fit(
        train["masked_text"],
        train["label"],
    )

    print("VALIDATION RESULTS")
    evaluate(
        model,
        validation,
        "Validation",
    )

    print("TEST RESULTS")
    evaluate(
        model,
        test,
        "Test",
    )

    MODEL_PATH.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    joblib.dump(model, MODEL_PATH)

    print("MODEL SAVED:")
    print(MODEL_PATH)


if __name__ == "__main__":
    main()