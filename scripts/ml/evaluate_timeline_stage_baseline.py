from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd

from ml.training.timeline_stage_baseline import (
    evaluate_stage_baseline,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


def main():
    train_path = DATA_DIR / "ncltm_train.csv"
    validation_path = DATA_DIR / "ncltm_validation.csv"

    train_df = pd.read_csv(train_path)
    validation_df = pd.read_csv(validation_path)

    stage_medians, metrics, _ = evaluate_stage_baseline(
        train_df,
        validation_df,
    )

    print("\nStage-conditioned baseline")
    print("==========================")

    print("\nTraining stage medians:")
    for bucket, value in stage_medians.items():
        print(f"Bucket {bucket}: {value:.2f} days")

    print("\nValidation metrics:")
    print(f"MAE:  {metrics['mae']:.4f}")
    print(f"RMSE: {metrics['rmse']:.4f}")
    print(f"R²:   {metrics['r2']:.4f}")


if __name__ == "__main__":
    main()