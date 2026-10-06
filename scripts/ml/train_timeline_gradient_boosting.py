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


def train_dataset(dataset_name):
    print("\n" + "=" * 60)
    print(f"Training Gradient Boosting timeline model: {dataset_name}")
    print("=" * 60)

    train_df = pd.read_csv(
        DATA_DIR / f"{dataset_name}_train.csv"
    )

    validation_df = pd.read_csv(
        DATA_DIR / f"{dataset_name}_validation.csv"
    )

    print(f"Train rows:      {len(train_df)}")
    print(f"Validation rows: {len(validation_df)}")

    model, metrics = train_model(
        train_df,
        validation_df,
    )

    print("\nValidation metrics:")

    for metric_name, value in metrics.items():
        print(f"  {metric_name.upper():6}: {value:.4f}")

    model_path = (
        MODEL_DIR /
        f"{dataset_name}_timeline_gradient_boosting.joblib"
    )

    joblib.dump(model, model_path)

    print(f"\nModel saved: {model_path}")


if __name__ == "__main__":
    train_dataset("ncltm")