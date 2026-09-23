import pandas as pd

from ml.features.timeline_features import build_timeline_training_data


def test_timeline_training_data_uses_disposed_cases():
    df = pd.DataFrame(
        {
            "filing_date": [
                "2023-01-01",
                "2023-02-01",
            ],
            "disposal_date": [
                "2023-04-01",
                None,
            ],
        }
    )

    result = build_timeline_training_data(df)

    assert len(result) == 1
    assert result.iloc[0]["actual_case_duration_days"] == 90