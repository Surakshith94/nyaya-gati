import pandas as pd
import joblib

from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.pipeline import Pipeline

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
    roc_auc_score,
)


SPLIT_DIR = Path("data/processed/classification/splits")
SOURCE_FILE = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)
MODEL_DIR = Path("ml/models/classification")

MODEL_DIR.mkdir(parents=True, exist_ok=True)


# -------------------------------------------------------------------
# LOAD ORIGINAL JUDGMENTS
# -------------------------------------------------------------------

source = pd.read_parquet(SOURCE_FILE)

source["source_index"] = source.index

text_lookup = (
    source
    .set_index("source_index")["full_text"]
    .astype(str)
)


# -------------------------------------------------------------------
# LOAD TEMPORAL SPLITS
# -------------------------------------------------------------------

train = pd.read_csv(SPLIT_DIR / "train.csv")
validation = pd.read_csv(SPLIT_DIR / "validation.csv")
test = pd.read_csv(SPLIT_DIR / "test.csv")


train["full_text"] = train["source_index"].map(text_lookup)
validation["full_text"] = validation["source_index"].map(text_lookup)
test["full_text"] = test["source_index"].map(text_lookup)


if train["full_text"].isna().any():
    raise ValueError("Missing judgment text in TRAIN set.")

if validation["full_text"].isna().any():
    raise ValueError("Missing judgment text in VALIDATION set.")

if test["full_text"].isna().any():
    raise ValueError("Missing judgment text in TEST set.")


print("=" * 80)
print("LINEAR SVM LEGAL CLASSIFICATION")
print("=" * 80)

print(f"\nTRAIN: {len(train)}")
print(f"VALIDATION: {len(validation)}")
print(f"TEST: {len(test)}")

print("\nTRAIN CLASS DISTRIBUTION:")
print(train["label"].value_counts().sort_index())


# -------------------------------------------------------------------
# DATA
# -------------------------------------------------------------------

X_train = train["full_text"]
y_train = train["label"]

X_validation = validation["full_text"]
y_validation = validation["label"]

X_test = test["full_text"]
y_test = test["label"]


# -------------------------------------------------------------------
# MODEL
# -------------------------------------------------------------------

model = Pipeline([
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
        LinearSVC(
            class_weight="balanced",
            random_state=42,
        ),
    ),
])


print("\nTraining model...")

model.fit(X_train, y_train)

print("Training complete.")


# -------------------------------------------------------------------
# EVALUATION
# -------------------------------------------------------------------

def evaluate(name, X, y):
    predictions = model.predict(X)

    # LinearSVC decision scores are used for ROC-AUC.
    decision_scores = model.decision_function(X)

    accuracy = accuracy_score(y, predictions)
    precision = precision_score(
        y,
        predictions,
        zero_division=0,
    )
    recall = recall_score(
        y,
        predictions,
        zero_division=0,
    )
    f1 = f1_score(
        y,
        predictions,
        zero_division=0,
    )
    roc_auc = roc_auc_score(
        y,
        decision_scores,
    )

    matrix = confusion_matrix(y, predictions)

    print("\n" + "-" * 80)
    print(f"{name.upper()} RESULTS")
    print("-" * 80)

    print(f"Accuracy : {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall   : {recall:.4f}")
    print(f"F1 Score : {f1:.4f}")
    print(f"ROC-AUC  : {roc_auc:.4f}")

    print("\nConfusion Matrix:")
    print(matrix)

    print("\nClassification Report:")
    print(
        classification_report(
            y,
            predictions,
            target_names=[
                "GENUINE",
                "FRIVOLOUS/ABUSIVE",
            ],
            zero_division=0,
        )
    )


# -------------------------------------------------------------------
# RUN EVALUATION
# -------------------------------------------------------------------

evaluate(
    "Validation",
    X_validation,
    y_validation,
)

evaluate(
    "Test",
    X_test,
    y_test,
)


# -------------------------------------------------------------------
# SAVE MODEL
# -------------------------------------------------------------------

model_path = MODEL_DIR / "svm_tfidf.joblib"

joblib.dump(model, model_path)

print("=" * 80)
print("MODEL SAVED")
print("=" * 80)

print(model_path)