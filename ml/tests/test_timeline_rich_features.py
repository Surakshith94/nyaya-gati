import pandas as pd

from ml.features.timeline_rich_features import (
    add_rich_timeline_features,
)


def test_rich_timeline_features():
    df = pd.DataFrame(
        {
            "case_type": ["Civil"],
            "case_category": ["Suits"],
            "case_nature": ["Main"],
            "case_age_days": [100],
            "hearing_count_so_far": [5],
            "days_since_last_hearing": [10],
            "has_hearings": [1],
        }
    )

    result = add_rich_timeline_features(df)

    assert result.loc[0, "hearing_frequency"] == 0.05
    assert result.loc[0, "case_age_per_hearing"] == 20