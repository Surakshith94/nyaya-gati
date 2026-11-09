from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd

from ml.training.timeline_total_duration_model import (
    train_total_duration_model,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


def evaluate_dataset(name):
    train_df = pd.read_csv(DATA_DIR / f"{name}_train.csv")
    validation_df = pd.read_csv(DATA_DIR / f"{name}_validation.csv")
    test_df = pd.read_csv(DATA_DIR / f"{name}_test.csv")

    model, validation_metrics, _ = train_total_duration_model(
        train_df,
        validation_df,
    )

    test_predictions = model.predict(
        test_df[
            [
                "case_type",
                "case_category",
                "case_nature",
                "case_age_days",
                "hearing_count_so_far",
                "days_since_last_hearing",
                "has_hearings",
            ]
        ]
    )

    y_test = test_df["target_actual_case_duration_days"]

    test_metrics = {
        "mae": mean_absolute_error(y_test, test_predictions),
        "rmse": mean_squared_error(y_test, test_predictions) ** 0.5,
        "r2": r2_score(y_test, test_predictions),
    }

    print(f"\n{name.upper()} TOTAL-DURATION MODEL")
    print("=" * 40)

    print("\nValidation:")
    print(f"MAE:  {validation_metrics['mae']:.4f}")
    print(f"RMSE: {validation_metrics['rmse']:.4f}")
    print(f"R²:   {validation_metrics['r2']:.4f}")

    print("\nUntouched Test:")
    print(f"MAE:  {test_metrics['mae']:.4f}")
    print(f"RMSE: {test_metrics['rmse']:.4f}")
    print(f"R²:   {test_metrics['r2']:.4f}")


if __name__ == "__main__":
    from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

    evaluate_dataset("ncltm")
    evaluate_dataset("bhc")