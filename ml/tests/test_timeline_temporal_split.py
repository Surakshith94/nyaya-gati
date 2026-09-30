import pandas as pd

from ml.features.timeline_temporal_split import (
    temporal_case_split,
)


def make_dataset():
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
            "value": i,
        })

        # Second snapshot of the same case.
        rows.append({
            "filing_no": f"CASE-{i}",
            "snapshot_date": date,
            "value": i + 100,
        })

    return pd.DataFrame(rows)


def test_temporal_split_keeps_cases_separate():
    df = make_dataset()

    train, validation, test = temporal_case_split(
        df,
        train_ratio=0.6,
        validation_ratio=0.2,
    )

    train_cases = set(train["filing_no"])
    validation_cases = set(validation["filing_no"])
    test_cases = set(test["filing_no"])

    assert train_cases.isdisjoint(validation_cases)
    assert train_cases.isdisjoint(test_cases)
    assert validation_cases.isdisjoint(test_cases)


def test_temporal_order():
    df = make_dataset()

    train, validation, test = temporal_case_split(
        df,
        train_ratio=0.6,
        validation_ratio=0.2,
    )

    assert train["snapshot_date"].max() <= (
        validation["snapshot_date"].min()
    )

    assert validation["snapshot_date"].max() <= (
        test["snapshot_date"].min()
    )


def test_all_rows_are_preserved():
    df = make_dataset()

    train, validation, test = temporal_case_split(
        df,
        train_ratio=0.6,
        validation_ratio=0.2,
    )

    assert len(train) + len(validation) + len(test) == len(df)