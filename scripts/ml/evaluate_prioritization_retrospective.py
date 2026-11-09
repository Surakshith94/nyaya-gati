from pathlib import Path

import pandas as pd


DATA_PATH = Path(
    "data/processed/xkdr/xkdr_bhc_hearing_snapshots.csv"
)


def calculate_urgency(row):
    age_score = min(row["case_age_days"] / 1825, 1.0)
    delay_score = min(row["days_since_last_hearing"] / 180, 1.0)

    hearing_count = row["hearing_count_so_far"]

    if hearing_count <= 0:
        frequency_score = 1.0
    else:
        frequency_score = max(
            0.0,
            1.0 - min(hearing_count / 20, 1.0),
        )

    score = (
        age_score * 0.20
        + delay_score * 0.25
        + frequency_score * 0.10
    )

    return round(score, 4)


def priority_level(score):
    if score >= 0.60:
        return "HIGH"
    elif score >= 0.30:
        return "MODERATE"
    return "LOW"


def main():
    df = pd.read_csv(DATA_PATH)

    df["urgency_score"] = df.apply(
        calculate_urgency,
        axis=1,
    )

    df["priority"] = df["urgency_score"].apply(
        priority_level
    )

    print("RETROSPECTIVE PRIORITIZATION EVALUATION")
    print("=" * 60)

    print(f"Snapshots: {len(df)}")
    print(f"Cases: {df['filing_no'].nunique()}")

    print("\nPRIORITY DISTRIBUTION")
    print("-" * 60)
    print(df["priority"].value_counts())

    print("\nEVENTUAL DURATION BY PRIORITY")
    print("-" * 60)

    summary = (
        df.groupby("priority")["actual_case_duration_days"]
        .agg(
            snapshots="count",
            mean_duration="mean",
            median_duration="median",
            max_duration="max",
        )
        .reindex(["LOW", "MODERATE", "HIGH"])
    )

    print(summary.round(2))

    print("\nLONG-DURATION RATE BY PRIORITY")
    print("-" * 60)

    for threshold in [365, 730]:
        print(f"\nDuration >= {threshold} days")

        rates = (
            df.assign(
                long_duration=
                df["actual_case_duration_days"] >= threshold
            )
            .groupby("priority")["long_duration"]
            .mean()
            .reindex(["LOW", "MODERATE", "HIGH"])
            * 100
        )

        for priority, rate in rates.items():
            print(f"{priority}: {rate:.2f}%")

    print("\nCORRELATION")
    print("-" * 60)

    correlation = df["urgency_score"].corr(
        df["actual_case_duration_days"]
    )

    print(
        "Urgency score vs eventual duration: "
        f"{correlation:.4f}"
    )

    print("\nMEAN URGENCY SCORE BY EVENTUAL DURATION")
    print("-" * 60)

    for threshold in [365, 730]:
        high = df[
            df["actual_case_duration_days"] >= threshold
        ]["urgency_score"]

        low = df[
            df["actual_case_duration_days"] < threshold
        ]["urgency_score"]

        print(f"\nThreshold: {threshold} days")
        print(
            f"Long-duration mean urgency: "
            f"{high.mean():.4f}"
        )
        print(
            f"Shorter-duration mean urgency: "
            f"{low.mean():.4f}"
        )


if __name__ == "__main__":
    main()