from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd

from ml.training.timeline_baseline import train_baseline, save_model, train_rich_baseline


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"
MODEL_DIR = BASE_DIR / "ml" / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)


def train_dataset(name: str):
    print(f"\n{'=' * 60}")
    print(f"Training rich timeline baseline: {name}")
    print(f"{'=' * 60}")

    train_path = DATA_DIR / f"{name}_train.csv"
    validation_path = DATA_DIR / f"{name}_validation.csv"

    train_df = pd.read_csv(train_path)
    validation_df = pd.read_csv(validation_path)

    print(f"Train rows:      {len(train_df)}")
    print(f"Validation rows: {len(validation_df)}")

    model, metrics = train_rich_baseline(
        train_df,
        validation_df,
    )

    print("\nValidation metrics:")
    for metric, value in metrics.items():
        print(f"  {metric.upper():5s}: {value:.4f}")

    model_path = MODEL_DIR / f"{name}_timeline_rich_baseline.joblib"
    save_model(model, model_path)

    print(f"\nModel saved: {model_path}")


if __name__ == "__main__":
    train_dataset("ncltm")