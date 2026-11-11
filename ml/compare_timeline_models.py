import joblib
import numpy as np
import pandas as pd

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)


TEST_PATH = (
    "data/processed/xkdr/timeline/ncltm_test.csv"
)

FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]

TARGET_COLUMN = "target_actual_case_duration_days"

MODELS = {
    "Gradient Boosting - Absolute Error":
        "ml/models/ncltm_timeline_gb_absolute_error.joblib",

    "Gradient Boosting - Huber":
        "ml/models/ncltm_timeline_gb_huber.joblib",

    "Gradient Boosting - Squared Error":
        "ml/models/ncltm_timeline_gb_squared_error.joblib",
}


def main():
    test_df = pd.read_csv(TEST_PATH)

    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df[TARGET_COLUMN]

    print("NYAYA-GATI Timeline Model Comparison")
    print("=" * 70)
    print(f"Test samples: {len(test_df)}")
    print()

    results = []

    for name, model_path in MODELS.items():
        model = joblib.load(model_path)

        predictions = model.predict(X_test)

        mae = mean_absolute_error(
            y_test,
            predictions,
        )

        rmse = np.sqrt(
            mean_squared_error(
                y_test,
                predictions,
            )
        )

        r2 = r2_score(
            y_test,
            predictions,
        )

        results.append(
            {
                "model": name,
                "mae": mae,
                "rmse": rmse,
                "r2": r2,
            }
        )

    results.sort(key=lambda result: result["mae"])

    for result in results:
        print(result["model"])
        print(f"  MAE  : {result['mae']:.4f} days")
        print(f"  RMSE : {result['rmse']:.4f} days")
        print(f"  R²   : {result['r2']:.4f}")
        print()

    print("Best model by MAE:")
    print(results[0]["model"])


if __name__ == "__main__":
    main()