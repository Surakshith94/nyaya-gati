import joblib
import pandas as pd

from pathlib import Path


MODEL_PATH = Path(
    "ml/models/classification/xgboost_leakage_safe.joblib"
)

TEST_PATH = Path(
    "data/processed/classification/leakage_safe_splits/test.parquet"
)


def main():
    model = joblib.load(MODEL_PATH)
    test = pd.read_parquet(TEST_PATH)

    X = test["masked_text"]
    y = test["label"]

    predictions = model.predict(X)
    probabilities = model.predict_proba(X)[:, 1]

    results = test[
        [
            "source_index",
            "decision_date",
            "case_type",
            "label",
        ]
    ].copy()

    results["predicted_label"] = predictions
    results["probability_positive"] = probabilities.round(4)
    results["correct"] = (
        results["label"] == results["predicted_label"]
    )

    print("XGBOOST TEST PREDICTION AUDIT")
    print()

    print("TOTAL TEST CASES:", len(results))
    print(
        "CORRECT:",
        results["correct"].sum()
    )
    print(
        "INCORRECT:",
        (~results["correct"]).sum()
    )
    print()

    print("ALL TEST PREDICTIONS")
    print("-" * 90)

    for _, row in results.iterrows():
        actual = (
            "FRIVOLOUS/ABUSIVE"
            if row["label"] == 1
            else "GENUINE"
        )

        predicted = (
            "FRIVOLOUS/ABUSIVE"
            if row["predicted_label"] == 1
            else "GENUINE"
        )

        status = "CORRECT" if row["correct"] else "WRONG"

        print(
            f'{int(row["source_index"]):5d} | '
            f'{row["decision_date"].date()} | '
            f'{str(row["case_type"]):5s} | '
            f'Actual: {actual:18s} | '
            f'Predicted: {predicted:18s} | '
            f'P(positive): {row["probability_positive"]:.4f} | '
            f'{status}'
        )

    print()
    print("MISCLASSIFIED CASES")
    print("-" * 90)

    wrong = results[~results["correct"]]

    if wrong.empty:
        print("NONE")
    else:
        print(
            wrong.to_string(index=False)
        )

    print()
    print("PREDICTION DISTRIBUTION")
    print(
        results["predicted_label"]
        .value_counts()
        .sort_index()
    )

    print()
    print("PROBABILITY SUMMARY")
    print(
        results["probability_positive"].describe()
    )


if __name__ == "__main__":
    main()