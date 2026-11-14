import pandas as pd

from ml.features.timeline_training_data import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    build_timeline_training_data,
)


def test_training_data_excludes_leakage_columns():
    snapshots = pd.DataFrame([
        {
            "filing_no": "A1",
            "snapshot_date": "2024-02-01",
            "case_type": "SUIT",
            "case_category": "Suits",
            "case_status": "Disposed",
            "case_nature": "Main",
            "case_age_days": 31,
            "hearing_count_so_far": 1,
            "days_since_last_hearing": 0,
            "has_hearings": True,
            "actual_case_duration_days": 91,
            "hearing_rate_per_100_days": 3.23,
            "average_hearing_interval_days": 0.0,
            "recent_hearing_interval_days": 0.0,
            "hearing_count_per_100_days": 3.23,
            "recent_interval_ratio": 0.0,
            "hearing_interval_trend": 0.0,
            "hearing_count_age_interaction": 31.0,
        }
    ])

    X, y = build_timeline_training_data(snapshots)

    assert list(X.columns) == FEATURE_COLUMNS
    assert "case_status" not in X.columns
    assert "snapshot_date" not in X.columns
    assert "filing_no" not in X.columns
    assert "actual_case_duration_days" not in X.columns

    assert list(y) == [91]


def test_missing_feature_is_rejected():
    snapshots = pd.DataFrame([
        {
            "case_type": "SUIT",
            "case_category": "Suits",
            "case_nature": "Main",
            "case_age_days": 31,
            "hearing_count_so_far": 1,
            "has_hearings": True,
            "actual_case_duration_days": 91,
        }
    ])

    try:
        build_timeline_training_data(snapshots)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert "days_since_last_hearing" in str(exc)