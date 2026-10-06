import pandas as pd

from ml.features.timeline_remaining import (
    build_remaining_duration_target,
)


def test_remaining_duration():
    df = pd.DataFrame(
        {
            "case_age_days": [20, 50, 100],
            "target_actual_case_duration_days": [100, 100, 100],
        }
    )

    result = build_remaining_duration_target(df)

    assert result["remaining_duration_days"].tolist() == [
        80,
        50,
        0,
    ]