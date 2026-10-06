import pandas as pd

from ml.training.timeline_bucket_classifier import (
    build_bucket_classifier,
    train_bucket_classifier,
)


def make_data():
    return pd.DataFrame(
        {
            "case_type": ["A", "B", "A", "B", "A", "B"],
            "case_category": ["X", "Y", "X", "Y", "X", "Y"],
            "case_nature": ["Main", "Connected", "Main", "Connected", "Main", "Connected"],
            "case_age_days": [10, 40, 100, 200, 400, 500],
            "hearing_count_so_far": [1, 2, 3, 4, 5, 6],
            "days_since_last_hearing": [1, 2, 3, 4, 5, 6],
            "has_hearings": [1, 1, 1, 1, 1, 1],
            "target_actual_case_duration_days": [
                20,
                60,
                120,
                250,
                500,
                600,
            ],
        }
    )


def test_build_bucket_classifier():
    model = build_bucket_classifier()

    assert model is not None


def test_train_bucket_classifier():
    df = make_data()

    model, metrics, predictions, y_validation = train_bucket_classifier(
        df,
        df,
    )

    assert model is not None
    assert "accuracy" in metrics
    assert "balanced_accuracy" in metrics
    assert "macro_f1" in metrics
    assert len(predictions) == len(y_validation)