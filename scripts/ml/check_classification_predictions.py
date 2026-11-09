import pandas as pd
import joblib

from pathlib import Path


SOURCE_FILE = Path(
    "data/raw/legal_judgments/indian_high_court_sample.parquet"
)

SPLIT_FILE = Path(
    "data/processed/classification/splits/test.csv"
)

MODEL_FILE = Path(
    "ml/models/classification/xgboost_tfidf.joblib"
)

VECTORIZER_FILE = Path(
    "ml/models/classification/xgboost_tfidf_vectorizer.joblib"
)


# -------------------------------------------------------------------
# LOAD DATA
# -------------------------------------------------------------------

source = pd.read_parquet(SOURCE_FILE)
source["source_index"] = source.index

test = pd.read_csv(SPLIT_FILE)

text_lookup = source.set_index("source_index")["full_text"].astype(str)

test["full_text"] = test["source_index"].map(text_lookup)

if test["full_text"].isna().any():
    raise ValueError("Missing judgment text in TEST set.")


# -------------------------------------------------------------------
# LOAD MODEL
# -------------------------------------------------------------------

model = joblib.load(MODEL_FILE)
vectorizer = joblib.load(VECTORIZER_FILE)


# -------------------------------------------------------------------
# PREDICT
# -------------------------------------------------------------------

X_test = vectorizer.transform(test["full_text"])

test["prediction"] = model.predict(X_test)
test["probability"] = model.predict_proba(X_test)[:, 1]

test["actual_label"] = test["label"]


# -------------------------------------------------------------------
# LABEL NAMES
# -------------------------------------------------------------------

label_names = {
    0: "GENUINE",
    1: "FRIVOLOUS/ABUSIVE",
}


test["actual"] = test["actual_label"].map(label_names)
test["predicted"] = test["prediction"].map(label_names)


# -------------------------------------------------------------------
# RESULTS
# -------------------------------------------------------------------

print("=" * 80)
print("XGBOOST TEST PREDICTION INSPECTION")
print("=" * 80)

print(f"\nTEST CASES: {len(test)}")

print("\nPREDICTION COUNTS:")
print(test["prediction"].value_counts().sort_index())


print("\n" + "-" * 80)
print("INCORRECT PREDICTIONS")
print("-" * 80)

wrong = test[test["actual_label"] != test["prediction"]]

print(f"\nIncorrect: {len(wrong)}")

for _, row in wrong.iterrows():

    print("\n" + "=" * 80)

    print("SOURCE INDEX:", row["source_index"])
    print("DATE:", row["decision_date"])
    print("CASE TYPE:", row["case_type"])
    print("ACTUAL:", row["actual"])
    print("PREDICTED:", row["predicted"])
    print("PROBABILITY:", round(row["probability"], 4))

    print("\nJUDGMENT TEXT:")
    print(row["full_text"][:3000])


print("\n" + "-" * 80)
print("ALL TEST PREDICTIONS")
print("-" * 80)

for _, row in test.iterrows():

    print(
        f"{row['source_index']} | "
        f"{row['decision_date']} | "
        f"Actual={row['actual']} | "
        f"Predicted={row['predicted']} | "
        f"Probability={row['probability']:.4f}"
    )


print("\n" + "=" * 80)
print("CHECK COMPLETE")
print("=" * 80)