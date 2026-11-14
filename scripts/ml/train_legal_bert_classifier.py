from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import torch

from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from transformers import AutoModel, AutoTokenizer


BASE_DIR = Path(__file__).resolve().parents[2]

SPLIT_DIR = (
    BASE_DIR
    / "data"
    / "processed"
    / "classification"
    / "leakage_safe_splits"
)

MODEL_DIR = (
    BASE_DIR
    / "ml"
    / "models"
    / "classification"
)

OUTPUT_PATH = MODEL_DIR / "legal_bert_logistic.joblib"

CHECKPOINT = "nlpaueb/legal-bert-base-uncased"

MAX_LENGTH = 512
BATCH_SIZE = 4


def load_split(name: str) -> pd.DataFrame:
    path = SPLIT_DIR / f"{name}.parquet"

    if not path.exists():
        raise FileNotFoundError(f"Missing split: {path}")

    df = pd.read_parquet(path)

    required = {"masked_text", "label"}

    missing = required - set(df.columns)

    if missing:
        raise ValueError(
            f"{name} split missing columns: {sorted(missing)}"
        )

    return df


def build_embeddings(
    texts: list[str],
    tokenizer,
    model,
    device: torch.device,
) -> np.ndarray:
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

        attention_mask = encoded["attention_mask"].unsqueeze(-1)

        masked_embeddings = (
            output.last_hidden_state * attention_mask
        )

        summed = masked_embeddings.sum(dim=1)

        counts = attention_mask.sum(dim=1).clamp(min=1)

        mean_pool = summed / counts

        embeddings.append(
            mean_pool.cpu().numpy()
        )

    return np.vstack(embeddings)


def evaluate(
    name: str,
    classifier,
    embeddings: np.ndarray,
    labels: np.ndarray,
):
    probabilities = classifier.predict_proba(embeddings)[:, 1]

    predictions = (
        probabilities >= 0.5
    ).astype(int)

    print()
    print(f"{name.upper()} RESULTS")
    print("-" * 40)
    print(
        "Accuracy:",
        round(accuracy_score(labels, predictions), 4),
    )
    print(
        "Precision:",
        round(
            precision_score(
                labels,
                predictions,
                zero_division=0,
            ),
            4,
        ),
    )
    print(
        "Recall:",
        round(
            recall_score(
                labels,
                predictions,
                zero_division=0,
            ),
            4,
        ),
    )
    print(
        "F1:",
        round(
            f1_score(
                labels,
                predictions,
                zero_division=0,
            ),
            4,
        ),
    )
    print(
        "ROC-AUC:",
        round(
            roc_auc_score(
                labels,
                probabilities,
            ),
            4,
        ),
    )


def main():
    MODEL_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    train = load_split("train")
    validation = load_split("validation")
    test = load_split("test")

    print("LEGAL-BERT CLASSIFIER TRAINING")
    print("=" * 50)
    print("Train:", len(train))
    print("Validation:", len(validation))
    print("Test:", len(test))
    print("Checkpoint:", CHECKPOINT)

    device = torch.device(
        "cuda"
        if torch.cuda.is_available()
        else "cpu"
    )

    print("Device:", device)

    tokenizer = AutoTokenizer.from_pretrained(
        CHECKPOINT
    )

    encoder = AutoModel.from_pretrained(
        CHECKPOINT
    ).to(device)

    print(
        "Hidden size:",
        encoder.config.hidden_size,
    )

    print("Building train embeddings...")

    train_embeddings = build_embeddings(
        train["masked_text"].astype(str).tolist(),
        tokenizer,
        encoder,
        device,
    )

    print(
        "Train embedding shape:",
        train_embeddings.shape,
    )

    classifier = LogisticRegression(
        max_iter=2000,
        random_state=42,
    )

    classifier.fit(
        train_embeddings,
        train["label"].astype(int).to_numpy(),
    )

    validation_embeddings = build_embeddings(
        validation["masked_text"].astype(str).tolist(),
        tokenizer,
        encoder,
        device,
    )

    test_embeddings = build_embeddings(
        test["masked_text"].astype(str).tolist(),
        tokenizer,
        encoder,
        device,
    )

    evaluate(
        "Validation",
        classifier,
        validation_embeddings,
        validation["label"].astype(int).to_numpy(),
    )

    evaluate(
        "Test",
        classifier,
        test_embeddings,
        test["label"].astype(int).to_numpy(),
    )

    artifact = {
        "classifier": classifier,
        "checkpoint": CHECKPOINT,
        "hidden_size": encoder.config.hidden_size,
        "max_length": MAX_LENGTH,
        "pooling": "attention_mask_mean",
        "task": "frivolous_case_classification",
        "leakage_safe": True,
    }

    joblib.dump(
        artifact,
        OUTPUT_PATH,
    )

    print()
    print("MODEL SAVED:")
    print(OUTPUT_PATH)


if __name__ == "__main__":
    main()
