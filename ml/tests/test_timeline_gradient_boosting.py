import pandas as pd

from ml.training.timeline_gradient_boosting import (
    build_model,
    train_model,
)


def make_data():
    return pd.DataFrame(
        {
            "case_type": ["A", "B", "A", "B", "A", "B"],
            "case_category": ["X", "Y", "X", "Y", "X", "Y"],
            "case_nature": [
                "Main",
                "Connected",
                "Main",
                "Connected",
                "Main",
                "Connected",
            ],
            "case_age_days": [10, 40, 100, 200, 300, 400],
            "hearing_count_so_far": [1, 2, 3, 4, 5, 6],
            "days_since_last_hearing": [1, 2, 3, 4, 5, 6],
            "has_hearings": [1, 1, 1, 1, 1, 1],
            "target_actual_case_duration_days": [
                20,
                60,
                120,
                220,
                320,
                420,
            ],
        }
    )


def test_build_model():
    for loss in [
        "huber",
        "squared_error",
        "absolute_error",
    ]:
        model = build_model(loss=loss)

        assert model is not None


def test_train_model():
    df = make_data()

    model, metrics = train_model(
        df,
        df,
    )

    assert model is not None
    assert "mae" in metrics
    assert "rmse" in metrics
    assert "r2" in metrics