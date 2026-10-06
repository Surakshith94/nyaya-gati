import pandas as pd

from ml.features.timeline_buckets import (
    add_duration_bucket,
)


def test_duration_buckets():
    df = pd.DataFrame(
        {
            "target_actual_case_duration_days": [
                10,
                30,
                31,
                90,
                91,
                180,
                181,
                365,
                366,
            ]
        }
    )

    result = add_duration_bucket(df)

    assert result["duration_bucket"].tolist() == [
        "0_30",
        "0_30",
        "31_90",
        "31_90",
        "91_180",
        "91_180",
        "181_365",
        "181_365",
        "365_plus",
    ]