import pandas as pd

from ml.features.prepare_timeline_dataset import (
    prepare_timeline_dataset,
)


def test_prepare_timeline_dataset():
    rows = []

    for i, date in enumerate(
        [
            "2022-01-01",
            "2022-02-01",
            "2022-03-01",
            "2022-04-01",
            "2022-05-01",
            "2022-06-01",
            "2022-07-01",
            "2022-08-01",
            "2022-09-01",
            "2022-10-01",
        ],
        start=1,
    ):
        rows.append({
            "filing_no": f"CASE-{i}",
            "snapshot_date": date,
            "case_type": "SUIT",
            "case_category": "Suits",
            "case_status": "Disposed",
            "case_nature": "Main",
            "case_age_days": i * 10,
            "hearing_count_so_far": i,
            "days_since_last_hearing": i,
            "has_hearings": True,
            "actual_case_duration_days": i * 50,
            "hearing_rate_per_100_days": 1.0,
            "average_hearing_interval_days": 30.0,
            "recent_hearing_interval_days": 30.0,
            "hearing_count_per_100_days": 1.0,
            "recent_interval_ratio": 1.0,
            "hearing_interval_trend": 0.0,
            "hearing_count_age_interaction": i * (i * 10),
        })

    df = pd.DataFrame(rows)

    result = prepare_timeline_dataset(df)

    assert set(result.keys()) == {
        "train",
        "validation",
        "test",
    }

    for X, y in result.values():
        assert "case_status" not in X.columns
        assert "snapshot_date" not in X.columns
        assert "filing_no" not in X.columns
        assert "actual_case_duration_days" not in X.columns
        assert len(X) == len(y)