from pathlib import Path

import numpy as np
import pandas as pd
import torch

from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.svm import SVC
from xgboost import XGBClassifier
from transformers import AutoModel, AutoTokenizer


BASE_DIR = Path(__file__).resolve().parents[2]

SPLIT_DIR = (
    BASE_DIR
    / "data"
    / "processed"
    / "classification"
    / "leakage_safe_splits"
)

CHECKPOINT = "nlpaueb/legal-bert-base-uncased"
MAX_LENGTH = 512
BATCH_SIZE = 4


def load_split(name):
    return pd.read_parquet(
        SPLIT_DIR / f"{name}.parquet"
    )


def build_embeddings(
    texts,
    tokenizer,
    model,
    device,
):
    embeddings = []

    model.eval()

    for start in range(0, len(texts), BATCH_SIZE):
        batch = texts[start:start + BATCH_SIZE]

        encoded = tokenizer(
            batch,
            padding=True,
            truncation=True,
            max_length=MAX_LENGTH,
            return_tensors="pt",
        )

        encoded = {
            key: value.to(device)
            for key, value in encoded.items()
        }

        with torch.no_grad():
            output = model(**encoded)

        mask = encoded["attention_mask"].unsqueeze(-1)

        summed = (
            output.last_hidden_state * mask
        ).sum(dim=1)

        counts = mask.sum(dim=1).clamp(min=1)

        pooled = summed / counts

        embeddings.append(
            pooled.cpu().numpy()
        )

    return np.vstack(embeddings)


def evaluate(name, classifier, X, y):
    probabilities = classifier.predict_proba(X)[:, 1]

    predictions = (
        probabilities >= 0.5
    ).astype(int)

    return {
        "Model": name,
        "Accuracy": accuracy_score(y, predictions),
        "Precision": precision_score(
            y,
            predictions,
            zero_division=0,
        ),
        "Recall": recall_score(
            y,
            predictions,
            zero_division=0,
        ),
        "F1": f1_score(
            y,
            predictions,
            zero_division=0,
        ),
        "ROC-AUC": roc_auc_score(
            y,
            probabilities,
        ),
    }


def main():
    train = load_split("train")
    validation = load_split("validation")
    test = load_split("test")

    device = torch.device(
        "cuda"
        if torch.cuda.is_available()
        else "cpu"
    )

    print("LEGAL-BERT CLASSIFIER COMPARISON")
    print("=" * 60)
    print("Checkpoint:", CHECKPOINT)
    print("Device:", device)

    tokenizer = AutoTokenizer.from_pretrained(
        CHECKPOINT
    )

    encoder = AutoModel.from_pretrained(
        CHECKPOINT
    ).to(device)

    X_train = build_embeddings(
        train["masked_text"].astype(str).tolist(),
        tokenizer,
        encoder,
        device,
    )

    X_validation = build_embeddings(
        validation["masked_text"].astype(str).tolist(),
        tokenizer,
        encoder,
        device,
    )

    X_test = build_embeddings(
        test["masked_text"].astype(str).tolist(),
        tokenizer,
        encoder,
        device,
    )

    y_train = train["label"].astype(int).to_numpy()
    y_validation = validation["label"].astype(int).to_numpy()
    y_test = test["label"].astype(int).to_numpy()

    classifiers = {
        "Legal-BERT + Logistic Regression":
            LogisticRegression(
                max_iter=2000,
                random_state=42,
            ),

        "Legal-BERT + SVM":
            SVC(
                probability=True,
                random_state=42,
            ),

        "Legal-BERT + Random Forest":
            RandomForestClassifier(
                n_estimators=300,
                random_state=42,
                n_jobs=-1,
            ),

        "Legal-BERT + XGBoost":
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
    }

    results = []

    for name, classifier in classifiers.items():
        print()
        print("Training:", name)

        classifier.fit(
            X_train,
            y_train,
        )

        results.append(
            evaluate(
                name,
                classifier,
                X_test,
                y_test,
            )
        )

    result_df = pd.DataFrame(results)

    for column in [
        "Accuracy",
        "Precision",
        "Recall",
        "F1",
        "ROC-AUC",
    ]:
        result_df[column] = result_df[column].round(4)

    result_df = result_df.sort_values(
        "F1",
        ascending=False,
    )

    print()
    print("=" * 60)
    print("TEST SET RESULTS")
    print("=" * 60)
    print(result_df.to_string(index=False))


if __name__ == "__main__":
    main()
