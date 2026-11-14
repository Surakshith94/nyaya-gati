from pathlib import Path
import sys

import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from ml.training.timeline_two_stage_model import (
    FEATURE_COLUMNS,
    train_two_stage_model,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


def run_dataset(name):
    train_df = pd.read_csv(DATA_DIR / f"{name}_train.csv")
    validation_df = pd.read_csv(DATA_DIR / f"{name}_validation.csv")

    classifier, _, metrics, _ = train_two_stage_model(
        train_df,
        validation_df,
    )

    predictions = classifier.predict(
        validation_df[FEATURE_COLUMNS]
    )

    actual = validation_df["remaining_hearings_bucket"]

    print("\n" + "=" * 60)
    print(f"{name.upper()} TWO-STAGE RESULTS")
    print("=" * 60)

    print(f"Stage 1 accuracy: {metrics['classifier_accuracy']:.4f}")
    print(f"Stage 2 MAE:       {metrics['mae']:.4f}")
    print(f"Stage 2 RMSE:      {metrics['rmse']:.4f}")
    print(f"Stage 2 R²:        {metrics['r2']:.4f}")

    print("\nStage 1 classification report:")
    print(
        classification_report(
            actual,
            predictions,
            labels=[
                "0",
                "1_2",
                "3_5",
                "6_10",
                "11_plus",
            ],
            zero_division=0,
        )
    )

    print("Stage 1 confusion matrix:")
    print(
        confusion_matrix(
            actual,
            predictions,
            labels=[
                "0",
                "1_2",
                "3_5",
                "6_10",
                "11_plus",
            ],
        )
    )


def main():
    run_dataset("bhc")
    run_dataset("ncltm")


if __name__ == "__main__":
    main()
