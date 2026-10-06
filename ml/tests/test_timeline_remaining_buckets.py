import pandas as pd

from ml.features.timeline_remaining_buckets import (
    add_remaining_duration_target,
    add_remaining_duration_bucket,
)


def test_remaining_duration_target():
    df = pd.DataFrame(
        {
            "target_actual_case_duration_days": [
                20,
                100,
                200,
                500,
            ],
            "case_age_days": [
                10,
                40,
                100,
                200,
            ],
        }
    )

    result = add_remaining_duration_target(df)

    assert result["remaining_duration_days"].tolist() == [
        10,
        60,
        100,
        300,
    ]


def test_remaining_duration_never_negative():
    df = pd.DataFrame(
        {
            "target_actual_case_duration_days": [50],
            "case_age_days": [100],
        }
    )

    result = add_remaining_duration_target(df)

    assert result["remaining_duration_days"].iloc[0] == 0


def test_remaining_duration_buckets():
    df = pd.DataFrame(
        {
            "remaining_duration_days": [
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

    result = add_remaining_duration_bucket(df)

    assert result["remaining_duration_bucket"].tolist() == [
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