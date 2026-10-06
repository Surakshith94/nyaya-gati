from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
)

from ml.features.timeline_buckets import add_duration_bucket
from ml.training.timeline_bucket_classifier import (
    train_bucket_classifier,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


BUCKETS = [
    "0_30",
    "31_90",
    "91_180",
    "181_365",
    "365_plus",
]


def analyze(name):
    print("\n" + "=" * 70)
    print(f"Bucket classifier validation analysis: {name}")
    print("=" * 70)

    train_df = pd.read_csv(
        DATA_DIR / f"{name}_train.csv"
    )

    validation_df = pd.read_csv(
        DATA_DIR / f"{name}_validation.csv"
    )

    model, metrics, predictions, y_validation = train_bucket_classifier(
        train_df,
        validation_df,
    )

    print("\nOverall metrics")
    print("-" * 40)

    for metric_name, value in metrics.items():
        print(f"{metric_name:20}: {value:.4f}")

    print("\nClassification report")
    print("-" * 40)

    print(
        classification_report(
            y_validation,
            predictions,
            labels=BUCKETS,
            zero_division=0,
        )
    )

    print("Confusion matrix")
    print("-" * 40)

    matrix = confusion_matrix(
        y_validation,
        predictions,
        labels=BUCKETS,
    )

    matrix_df = pd.DataFrame(
        matrix,
        index=[f"Actual {b}" for b in BUCKETS],
        columns=[f"Pred {b}" for b in BUCKETS],
    )

    print(matrix_df.to_string())

    print("\nActual distribution")
    print("-" * 40)

    actual_counts = (
        pd.Series(y_validation)
        .value_counts()
        .reindex(BUCKETS, fill_value=0)
    )

    for bucket, count in actual_counts.items():
        percentage = count / len(y_validation) * 100
        print(
            f"{bucket:>10}: {count:4} ({percentage:6.2f}%)"
        )

    print("\nPredicted distribution")
    print("-" * 40)

    predicted_counts = (
        pd.Series(predictions)
        .value_counts()
        .reindex(BUCKETS, fill_value=0)
    )

    for bucket, count in predicted_counts.items():
        percentage = count / len(predictions) * 100
        print(
            f"{bucket:>10}: {count:4} ({percentage:6.2f}%)"
        )


if __name__ == "__main__":
    analyze("ncltm")