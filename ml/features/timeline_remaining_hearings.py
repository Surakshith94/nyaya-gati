import pandas as pd


REMAINING_HEARING_BUCKETS = [
    "0",
    "1_2",
    "3_5",
    "6_10",
    "11_plus",
]


def add_remaining_hearings_target(
    snapshots: pd.DataFrame,
) -> pd.DataFrame:
    data = snapshots.copy()

    required = [
        "filing_no",
        "hearing_count_so_far",
    ]

    missing = [
        column
        for column in required
        if column not in data.columns
    ]

    if missing:
        raise ValueError(
            f"Missing required columns: {missing}"
        )

    total_hearings = (
        data.groupby("filing_no")["hearing_count_so_far"]
        .transform("max")
    )

    data["remaining_hearings"] = (
        total_hearings - data["hearing_count_so_far"]
    ).clip(lower=0)

    data["remaining_hearings_bucket"] = pd.cut(
        data["remaining_hearings"],
        bins=[-1, 0, 2, 5, 10, float("inf")],
        labels=REMAINING_HEARING_BUCKETS,
    ).astype(str)

    return data
