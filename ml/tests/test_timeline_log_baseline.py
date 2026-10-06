import pandas as pd

from ml.training.timeline_log_baseline import train_log_baseline


def test_log_baseline_fit_and_predict():
    df = pd.DataFrame(
        {
            "case_type": ["Civil", "Civil", "Criminal", "Criminal"],
            "case_category": ["A", "B", "A", "B"],
            "case_nature": ["Main", "Connected", "Main", "Connected"],
            "case_age_days": [10, 20, 30, 40],
            "hearing_count_so_far": [1, 2, 3, 4],
            "days_since_last_hearing": [1, 2, 3, 4],
            "has_hearings": [1, 1, 1, 1],
            "target_actual_case_duration_days": [20, 40, 60, 80],
        }
    )

    model, metrics = train_log_baseline(df, df)

    predictions = model.predict(df.drop(
        columns=["target_actual_case_duration_days"]
    ))

    assert len(predictions) == 4
    assert all(predictions >= 0)
    assert set(metrics.keys()) == {"mae", "rmse", "r2"}