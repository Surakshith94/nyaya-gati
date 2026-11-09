from pathlib import Path
import sys

import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from ml.training.timeline_two_stage_model import train_two_stage_model


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


def main():
    train_df = pd.read_csv(DATA_DIR / "ncltm_train.csv")
    validation_df = pd.read_csv(DATA_DIR / "ncltm_validation.csv")

    _, _, metrics, _ = train_two_stage_model(
        train_df,
        validation_df,
    )

    print("\nTwo-stage NCLTM results:")
    print(f"Classifier accuracy: {metrics['classifier_accuracy']:.4f}")
    print(f"MAE: {metrics['mae']:.4f}")
    print(f"RMSE: {metrics['rmse']:.4f}")
    print(f"R²: {metrics['r2']:.4f}")


if __name__ == "__main__":
    main()