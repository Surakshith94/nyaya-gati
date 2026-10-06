import pandas as pd

from ml.features.timeline_lifecycle_features import (
    add_lifecycle_features,
)


def test_lifecycle_features():
    df = pd.DataFrame(
        {
            "case_type": ["IBC"],
            "case_category": ["IBC"],
            "case_nature": ["Main"],
            "case_age_days": [100],
            "hearing_count_so_far": [5],
            "days_since_last_hearing": [9],
            "has_hearings": [1],
        }
    )

    result = add_lifecycle_features(df)

    assert result.loc[0, "hearing_rate"] == 0.05
    assert result.loc[0, "recent_activity_ratio"] == 0.1
    assert result.loc[0, "age_hearing_interaction"] == 500