from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import pandas as pd

from ml.training.timeline_gradient_boosting import train_model


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"
MODEL_DIR = BASE_DIR / "ml" / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)


LOSSES = [
    "huber",
    "squared_error",
    "absolute_error",
]


def train_loss(dataset_name, loss):
    print("\n" + "=" * 60)
    print(f"Gradient Boosting loss experiment: {loss}")
    print("=" * 60)

    train_df = pd.read_csv(
        DATA_DIR / f"{dataset_name}_train.csv"
    )

    validation_df = pd.read_csv(
        DATA_DIR / f"{dataset_name}_validation.csv"
    )

    model, metrics = train_model(
        train_df,
        validation_df,
        loss=loss,
    )

    print("\nValidation metrics:")

    for metric_name, value in metrics.items():
        print(f"  {metric_name.upper():6}: {value:.4f}")

    model_path = (
        MODEL_DIR /
        f"{dataset_name}_timeline_gb_{loss}.joblib"
    )

    joblib.dump(model, model_path)

    print(f"\nModel saved: {model_path}")

    return metrics


if __name__ == "__main__":
    dataset_name = "ncltm"

    results = {}

    for loss in LOSSES:
        results[loss] = train_loss(
            dataset_name,
            loss,
        )

    print("\n" + "=" * 60)
    print("LOSS FUNCTION COMPARISON")
    print("=" * 60)

    print(
        f"{'Loss':<18}"
        f"{'MAE':>12}"
        f"{'RMSE':>12}"
        f"{'R2':>12}"
    )

    for loss, metrics in results.items():
        print(
            f"{loss:<18}"
            f"{metrics['mae']:>12.4f}"
            f"{metrics['rmse']:>12.4f}"
            f"{metrics['r2']:>12.4f}"
        )