from pathlib import Path

import pandas as pd


HEARINGS_PATH = Path("data/raw/xkdr/xkdr_bhc_hearings.csv")
SNAPSHOTS_PATH = Path(
    "data/processed/xkdr/xkdr_bhc_hearing_snapshots.csv"
)

DELAY_THRESHOLD_DAYS = 90


def main():
    hearings = pd.read_csv(HEARINGS_PATH)
    snapshots = pd.read_csv(SNAPSHOTS_PATH)

    hearings["hearing_date"] = pd.to_datetime(hearings["hearing_date"])
    snapshots["snapshot_date"] = pd.to_datetime(snapshots["snapshot_date"])

    hearings = hearings.sort_values(["filing_no", "hearing_date"])

    # For every snapshot, find the first hearing strictly after it.
    future_hearings = hearings.merge(
        snapshots[["filing_no", "snapshot_date"]],
        on="filing_no",
        how="inner",
    )

    future_hearings = future_hearings[
        future_hearings["hearing_date"] > future_hearings["snapshot_date"]
    ]

    next_hearing = (
        future_hearings
        .groupby(["filing_no", "snapshot_date"])["hearing_date"]
        .min()
        .reset_index()
    )

    snapshots = snapshots.merge(
        next_hearing,
        on=["filing_no", "snapshot_date"],
        how="left",
    )

    snapshots["future_hearing_gap_days"] = (
        snapshots["hearing_date"] - snapshots["snapshot_date"]
    ).dt.days

    snapshots["future_prolonged_delay"] = (
        snapshots["future_hearing_gap_days"] >= DELAY_THRESHOLD_DAYS
    ).astype(int)

    print("\nFUTURE HEARING DELAY TARGET")
    print("=" * 50)

    print(f"Total snapshots: {len(snapshots)}")

    print("\nFuture hearing availability:")
    print(
        snapshots["future_hearing_gap_days"]
        .notna()
        .value_counts()
        .sort_index()
    )

    valid = snapshots[snapshots["future_hearing_gap_days"].notna()].copy()

    print(f"\nSnapshots with a future hearing: {len(valid)}")

    print("\nFuture gap distribution:")
    print(valid["future_hearing_gap_days"].describe())

    print("\nTarget distribution:")
    print(valid["future_prolonged_delay"].value_counts().sort_index())

    print("\nTarget percentages:")
    print(
        valid["future_prolonged_delay"]
        .value_counts(normalize=True)
        .sort_index()
        .mul(100)
        .round(2)
    )

    print("\nFuture gap percentiles:")
    print(
        valid["future_hearing_gap_days"].quantile(
            [0.50, 0.75, 0.90, 0.95, 0.99]
        )
    )

    print("\nThreshold:")
    print(f"{DELAY_THRESHOLD_DAYS} days")


if __name__ == "__main__":
    main()