import pandas as pd
import joblib

from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
    roc_auc_score,
)

from xgboost import XGBClassifier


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
# LOAD OFFICIAL TEMPORAL SPLITS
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
print("XGBOOST LEGAL CLASSIFICATION")
print("=" * 80)

print(f"\nTRAIN: {len(train)}")
print(f"VALIDATION: {len(validation)}")
print(f"TEST: {len(test)}")

print("\nTRAIN CLASS DISTRIBUTION:")
print(train["label"].value_counts().sort_index())


# -------------------------------------------------------------------
# TF-IDF
# -------------------------------------------------------------------

vectorizer = TfidfVectorizer(
    lowercase=True,
    strip_accents="unicode",
    ngram_range=(1, 2),
    min_df=2,
    max_df=0.95,
    sublinear_tf=True,
    max_features=50000,
)

print("\nBuilding TF-IDF features...")

X_train = vectorizer.fit_transform(train["full_text"])
X_validation = vectorizer.transform(validation["full_text"])
X_test = vectorizer.transform(test["full_text"])

y_train = train["label"]
y_validation = validation["label"]
y_test = test["label"]

print(f"Features: {X_train.shape[1]}")


# -------------------------------------------------------------------
# MODEL
# -------------------------------------------------------------------

model = XGBClassifier(
    n_estimators=300,
    max_depth=4,
    learning_rate=0.05,
    subsample=0.9,
    colsample_bytree=0.8,
    objective="binary:logistic",
    eval_metric="logloss",
    random_state=42,
    n_jobs=-1,
)


print("\nTraining model...")

model.fit(
    X_train,
    y_train,
)

print("Training complete.")


# -------------------------------------------------------------------
# EVALUATION
# -------------------------------------------------------------------

def evaluate(name, X, y):

    predictions = model.predict(X)
    probabilities = model.predict_proba(X)[:, 1]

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
        probabilities,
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
# SAVE MODEL + VECTORIZER
# -------------------------------------------------------------------

model_path = MODEL_DIR / "xgboost_tfidf.joblib"
vectorizer_path = MODEL_DIR / "xgboost_tfidf_vectorizer.joblib"

joblib.dump(model, model_path)
joblib.dump(vectorizer, vectorizer_path)

print("=" * 80)
print("MODEL SAVED")
print("=" * 80)

print(model_path)
print(vectorizer_path)