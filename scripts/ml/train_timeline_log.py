from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import pandas as pd

from ml.training.timeline_log_baseline import train_log_baseline


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"
MODEL_DIR = BASE_DIR / "ml" / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)


def train_dataset(name: str):
    print(f"\n{'=' * 60}")
    print(f"Training log-target timeline baseline: {name}")
    print(f"{'=' * 60}")

    train_df = pd.read_csv(DATA_DIR / f"{name}_train.csv")
    validation_df = pd.read_csv(DATA_DIR / f"{name}_validation.csv")

    print(f"Train rows:      {len(train_df)}")
    print(f"Validation rows: {len(validation_df)}")

    model, metrics = train_log_baseline(
        train_df,
        validation_df,
    )

    print("\nValidation metrics:")
    for metric, value in metrics.items():
        print(f"  {metric.upper():5s}: {value:.4f}")

    model_path = MODEL_DIR / f"{name}_timeline_log_baseline.joblib"
    joblib.dump(model, model_path)

    print(f"\nModel saved: {model_path}")


if __name__ == "__main__":
    train_dataset("ncltm")