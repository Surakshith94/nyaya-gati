import pandas as pd

from ml.training.timeline_lifecycle_model import (
    train_lifecycle_model,
)


def test_lifecycle_model_fit():
    df = pd.DataFrame(
        {
            "case_type": ["IBC", "IBC", "IBC", "IBC"],
            "case_category": ["IBC"] * 4,
            "case_nature": ["Main", "Connected", "Main", "Connected"],
            "case_age_days": [10, 20, 30, 40],
            "hearing_count_so_far": [1, 2, 3, 4],
            "days_since_last_hearing": [1, 2, 3, 4],
            "has_hearings": [1, 1, 1, 1],
            "target_actual_case_duration_days": [30, 50, 70, 90],
        }
    )

    model, metrics = train_lifecycle_model(df, df)

    assert model is not None
    assert set(metrics.keys()) == {"mae", "rmse", "r2"}