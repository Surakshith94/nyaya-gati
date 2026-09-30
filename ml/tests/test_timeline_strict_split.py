import pandas as pd

from ml.features.timeline_strict_split import (
    strict_temporal_case_split,
)


def test_cases_do_not_cross_splits():
    df = pd.DataFrame([
        {"filing_no": "A", "snapshot_date": "2022-01-01"},
        {"filing_no": "A", "snapshot_date": "2022-01-10"},

        {"filing_no": "B", "snapshot_date": "2022-04-01"},
        {"filing_no": "B", "snapshot_date": "2022-04-10"},

        {"filing_no": "C", "snapshot_date": "2022-07-01"},
        {"filing_no": "C", "snapshot_date": "2022-07-10"},
    ])

    train, validation, test = strict_temporal_case_split(
        df,
        train_ratio=0.4,
        validation_ratio=0.3,
    )

    train_cases = set(train["filing_no"])
    validation_cases = set(validation["filing_no"])
    test_cases = set(test["filing_no"])

    assert train_cases.isdisjoint(validation_cases)
    assert train_cases.isdisjoint(test_cases)
    assert validation_cases.isdisjoint(test_cases)


def test_split_is_chronological():
    df = pd.DataFrame([
        {"filing_no": "A", "snapshot_date": "2022-01-01"},
        {"filing_no": "B", "snapshot_date": "2022-04-01"},
        {"filing_no": "C", "snapshot_date": "2022-07-01"},
    ])

    train, validation, test = strict_temporal_case_split(
        df,
        train_ratio=0.4,
        validation_ratio=0.3,
    )

    if not train.empty and not validation.empty:
        assert (
            train["snapshot_date"].max()
            < validation["snapshot_date"].min()
        )

    if not validation.empty and not test.empty:
        assert (
            validation["snapshot_date"].max()
            < test["snapshot_date"].min()
        )


def test_all_selected_cases_are_whole():
    df = pd.DataFrame([
        {"filing_no": "A", "snapshot_date": "2022-01-01"},
        {"filing_no": "A", "snapshot_date": "2022-01-10"},
        {"filing_no": "B", "snapshot_date": "2022-05-01"},
        {"filing_no": "B", "snapshot_date": "2022-05-10"},
        {"filing_no": "C", "snapshot_date": "2022-09-01"},
        {"filing_no": "C", "snapshot_date": "2022-09-10"},
    ])

    train, validation, test = strict_temporal_case_split(df)

    selected = pd.concat(
        [train, validation, test]
    )

    for case_id, group in selected.groupby("filing_no"):
        original = df[
            df["filing_no"] == case_id
        ]

        assert len(group) == len(original)