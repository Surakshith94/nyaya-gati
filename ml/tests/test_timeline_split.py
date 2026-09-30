import pandas as pd

from ml.features.timeline_split import split_by_case


def test_split_keeps_cases_separate():
    df = pd.DataFrame([
        {"filing_no": "A", "value": 1},
        {"filing_no": "A", "value": 2},
        {"filing_no": "A", "value": 3},
        {"filing_no": "B", "value": 4},
        {"filing_no": "B", "value": 5},
        {"filing_no": "C", "value": 6},
        {"filing_no": "C", "value": 7},
        {"filing_no": "D", "value": 8},
        {"filing_no": "E", "value": 9},
        {"filing_no": "F", "value": 10},
    ])

    train, test = split_by_case(
        df,
        test_size=0.3,
        random_state=42,
    )

    train_cases = set(train["filing_no"])
    test_cases = set(test["filing_no"])

    assert train_cases.isdisjoint(test_cases)


def test_split_preserves_all_rows():
    df = pd.DataFrame([
        {"filing_no": "A", "value": 1},
        {"filing_no": "A", "value": 2},
        {"filing_no": "B", "value": 3},
        {"filing_no": "C", "value": 4},
        {"filing_no": "D", "value": 5},
    ])

    train, test = split_by_case(
        df,
        test_size=0.4,
        random_state=42,
    )

    assert len(train) + len(test) == len(df)