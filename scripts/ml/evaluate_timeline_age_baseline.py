from pathlib import Path

import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


DATA_DIR = Path("data/processed/xkdr/timeline")


def evaluate(name):
    test_df = pd.read_csv(DATA_DIR / f"{name}_test.csv")

    actual = test_df["target_actual_case_duration_days"]
    predictions = test_df["case_age_days"]

    mae = mean_absolute_error(actual, predictions)
    rmse = mean_squared_error(actual, predictions) ** 0.5
    r2 = r2_score(actual, predictions)

    print(f"\n{name.upper()} AGE-ONLY BASELINE")
    print("=" * 40)
    print(f"Rows: {len(test_df)}")
    print(f"MAE:  {mae:.4f}")
    print(f"RMSE: {rmse:.4f}")
    print(f"R²:   {r2:.4f}")


if __name__ == "__main__":
    evaluate("ncltm")
    evaluate("bhc")