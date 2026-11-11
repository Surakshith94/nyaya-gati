import joblib
import numpy as np
import pandas as pd

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)


MODEL_PATH = (
    "ml/models/ncltm_timeline_gb_absolute_error.joblib"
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


def main():
    model = joblib.load(MODEL_PATH)
    test_df = pd.read_csv(TEST_PATH)

    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df[TARGET_COLUMN]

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

    print("NYAYA-GATI Timeline Model Evaluation")
    print("=" * 45)
    print(f"Test samples : {len(test_df)}")
    print(f"MAE          : {mae:.4f} days")
    print(f"RMSE         : {rmse:.4f} days")
    print(f"R²           : {r2:.4f}")


if __name__ == "__main__":
    main()