import pandas as pd

from ml.training.timeline_baseline import (
    build_model,
    evaluate_model,
)


def make_data():
    return pd.DataFrame([
        {
            "case_type": "SUIT",
            "case_category": "Suits",
            "case_nature": "Main",
            "case_age_days": 10,
            "hearing_count_so_far": 1,
            "days_since_last_hearing": 0,
            "has_hearings": True,
            "target_actual_case_duration_days": 100,
        },
        {
            "case_type": "SUIT",
            "case_category": "Suits",
            "case_nature": "Main",
            "case_age_days": 30,
            "hearing_count_so_far": 2,
            "days_since_last_hearing": 20,
            "has_hearings": True,
            "target_actual_case_duration_days": 150,
        },
        {
            "case_type": "COMMERCIAL",
            "case_category": "Commercial Suits",
            "case_nature": "Main",
            "case_age_days": 60,
            "hearing_count_so_far": 3,
            "days_since_last_hearing": 30,
            "has_hearings": True,
            "target_actual_case_duration_days": 250,
        },
        {
            "case_type": "COMMERCIAL",
            "case_category": "Commercial Suits",
            "case_nature": "Connected",
            "case_age_days": 90,
            "hearing_count_so_far": 4,
            "days_since_last_hearing": 30,
            "has_hearings": True,
            "target_actual_case_duration_days": 300,
        },
    ])


def test_model_can_fit_and_predict():
    df = make_data()

    X = df.drop(
        columns=["target_actual_case_duration_days"]
    )

    y = df["target_actual_case_duration_days"]

    model = build_model()

    model.fit(X, y)

    predictions = model.predict(X)

    assert len(predictions) == len(df)


def test_evaluation_returns_metrics():
    df = make_data()

    X = df.drop(
        columns=["target_actual_case_duration_days"]
    )

    y = df["target_actual_case_duration_days"]

    model = build_model()

    model.fit(X, y)

    metrics = evaluate_model(
        model,
        X,
        y,
    )

    assert set(metrics.keys()) == {
        "mae",
        "rmse",
        "r2",
    }

    assert metrics["mae"] >= 0
    assert metrics["rmse"] >= 0