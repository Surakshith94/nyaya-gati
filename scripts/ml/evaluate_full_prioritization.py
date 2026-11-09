from pathlib import Path

import pandas as pd


DATA_PATH = Path(
    "data/processed/xkdr/xkdr_bhc_hearing_snapshots.csv"
)


def timeline_remaining_days(row):
    # Validated age-only baseline:
    # predicted total duration = current case age.
    predicted_total = row["case_age_days"]

    return max(
        0,
        predicted_total - row["case_age_days"],
    )


def calculate_merit():
    # Merit factors are not present in the historical XKDR snapshot.
    # Therefore, retrospective evaluation focuses on the
    # evidence-supported urgency component.
    return 0.50


def calculate_urgency(row):
    merit_score = calculate_merit()

    age_score = min(
        row["case_age_days"] / 1825,
        1.0,
    )

    delay_score = min(
        row["days_since_last_hearing"] / 180,
        1.0,
    )

    hearing_frequency_score = max(
        0.0,
        1.0 - min(
            row["hearing_count_so_far"] / 20,
            1.0,
        ),
    )

    predicted_remaining = timeline_remaining_days(row)

    remaining_score = min(
        predicted_remaining / 365,
        1.0,
    )

    urgency = (
        merit_score * 0.25
        + age_score * 0.20
        + delay_score * 0.25
        + hearing_frequency_score * 0.10
        + remaining_score * 0.20
    )

    return round(urgency, 4)


def priority_level(score):
    if score >= 0.75:
        return "CRITICAL"
    elif score >= 0.50:
        return "HIGH"
    elif score >= 0.25:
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

    print("FULL PRIORITIZATION RETROSPECTIVE EVALUATION")
    print("=" * 65)

    print(f"Snapshots: {len(df)}")
    print(f"Cases: {df['filing_no'].nunique()}")

    print("\nPRIORITY DISTRIBUTION")
    print("-" * 65)
    print(df["priority"].value_counts())

    print("\nURGENCY SCORE")
    print("-" * 65)
    print(df["urgency_score"].describe().round(4))

    print("\nEVENTUAL DURATION BY PRIORITY")
    print("-" * 65)

    summary = (
        df.groupby("priority")["actual_case_duration_days"]
        .agg(
            snapshots="count",
            mean_duration="mean",
            median_duration="median",
            max_duration="max",
        )
        .reindex(
            ["LOW", "MODERATE", "HIGH", "CRITICAL"]
        )
    )

    print(summary.round(2))

    print("\nLONG-DURATION RATE")
    print("-" * 65)

    for threshold in [365, 730]:
        print(f"\nDuration >= {threshold} days")

        rates = (
            df.assign(
                long_duration=
                df["actual_case_duration_days"] >= threshold
            )
            .groupby("priority")["long_duration"]
            .mean()
            .reindex(
                ["LOW", "MODERATE", "HIGH", "CRITICAL"]
            )
            * 100
        )

        for priority, rate in rates.items():
            if pd.notna(rate):
                print(f"{priority}: {rate:.2f}%")

    print("\nCORRELATION")
    print("-" * 65)

    correlation = df["urgency_score"].corr(
        df["actual_case_duration_days"]
    )

    print(
        "Urgency score vs eventual duration: "
        f"{correlation:.4f}"
    )


if __name__ == "__main__":
    main()