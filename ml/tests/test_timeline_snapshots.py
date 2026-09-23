import pandas as pd

from ml.features.timeline_snapshots import build_historical_snapshots


def test_build_historical_snapshots():
    df = pd.DataFrame([
        {
            "filing_no": "A1",
            "filing_date": "2024-01-01",
            "disposal_date": "2024-04-01",
            "first_hearing_date": "2024-02-01",
            "last_hearing_date": "2024-03-15",
            "case_typology": "SUIT",
            "case_category": "Suits",
            "case_status": "Disposed",
            "case_nature": "Main",
        },
        {
            "filing_no": "A2",
            "filing_date": "2024-01-01",
            "disposal_date": None,
            "first_hearing_date": "2024-02-01",
            "last_hearing_date": "2024-02-01",
            "case_typology": "SUIT",
            "case_category": "Suits",
            "case_status": "Pending",
            "case_nature": "Main",
        },
    ])

    result = build_historical_snapshots(df)

    assert len(result) == 1
    assert result.iloc[0]["filing_no"] == "A1"
    assert result.iloc[0]["case_age_days"] == 31
    assert result.iloc[0]["hearing_count_so_far"] == 1
    assert result.iloc[0]["actual_case_duration_days"] == 91