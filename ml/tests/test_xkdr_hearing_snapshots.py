import pandas as pd

from ml.features.xkdr_hearing_snapshots import (
    build_xkdr_hearing_snapshots,
)


def test_creates_one_snapshot_per_hearing():
    matters = pd.DataFrame([
        {
            "filing_no": "A1",
            "filing_date": "2024-01-01",
            "disposal_date": "2024-04-01",
            "case_typology": "SUIT",
            "case_category": "Suits",
            "case_status": "Disposed",
            "case_nature": "Main",
        }
    ])

    hearings = pd.DataFrame([
        {
            "filing_no": "A1",
            "hearing_date": "2024-01-10",
        },
        {
            "filing_no": "A1",
            "hearing_date": "2024-02-15",
        },
        {
            "filing_no": "A1",
            "hearing_date": "2024-03-20",
        },
    ])

    result = build_xkdr_hearing_snapshots(
        matters,
        hearings,
    )

    assert len(result) == 3

    assert result.iloc[0]["hearing_count_so_far"] == 1
    assert result.iloc[1]["hearing_count_so_far"] == 2
    assert result.iloc[2]["hearing_count_so_far"] == 3

    assert result.iloc[0]["days_since_last_hearing"] == 0
    assert result.iloc[1]["days_since_last_hearing"] == 36
    assert result.iloc[2]["days_since_last_hearing"] == 34

    assert result.iloc[0]["case_age_days"] == 9
    assert result.iloc[2]["case_age_days"] == 79

    assert (
        result.iloc[0]["actual_case_duration_days"]
        == 91
    )
    
    assert round(
        result.iloc[0]["hearing_count_per_100_days"],
        6,
    ) == round(100 / 9, 6)

    assert round(
        result.iloc[1]["hearing_count_per_100_days"],
        6,
    ) == round(200 / 45, 6)

    assert round(
        result.iloc[2]["hearing_count_per_100_days"],
        6,
    ) == round(300 / 79, 6)
    assert round(
        result.iloc[2]["hearing_count_per_100_days"],
        6,
    ) == round(
        300 / 79,
        6,
    )

    assert result.iloc[0]["recent_interval_ratio"] == 0
    assert result.iloc[1]["recent_interval_ratio"] == 1
    assert round(result.iloc[2]["recent_interval_ratio"], 6) == round(
        34 / 35,
        6,
    )

    assert result.iloc[0]["hearing_interval_trend"] == 0
    assert result.iloc[1]["hearing_interval_trend"] == 0
    assert result.iloc[2]["hearing_interval_trend"] == -2
    

    assert result.iloc[0]["hearing_count_age_interaction"] == 9
    assert result.iloc[1]["hearing_count_age_interaction"] == 90
    assert result.iloc[2]["hearing_count_age_interaction"] == 237


def test_excludes_hearings_after_disposal():
    matters = pd.DataFrame([
        {
            "filing_no": "A1",
            "filing_date": "2024-01-01",
            "disposal_date": "2024-03-01",
            "case_typology": "SUIT",
            "case_category": "Suits",
            "case_status": "Disposed",
            "case_nature": "Main",
        }
    ])

    hearings = pd.DataFrame([
        {
            "filing_no": "A1",
            "hearing_date": "2024-02-01",
        },
        {
            "filing_no": "A1",
            "hearing_date": "2024-04-01",
        },
    ])

    result = build_xkdr_hearing_snapshots(
        matters,
        hearings,
    )

    assert len(result) == 1
    assert result.iloc[0]["snapshot_date"] == pd.Timestamp(
        "2024-02-01"
    )