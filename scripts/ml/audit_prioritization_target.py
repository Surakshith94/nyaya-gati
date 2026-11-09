from pathlib import Path

import pandas as pd


DATA_PATH = Path(
    "data/processed/xkdr/xkdr_bhc_hearing_snapshots.csv"
)


def main():
    df = pd.read_csv(DATA_PATH)

    print("PRIORITIZATION TARGET AUDIT")
    print("=" * 60)

    print(f"Rows: {len(df)}")
    print(f"Cases: {df['filing_no'].nunique()}")

    print("\nCOLUMNS")
    print("-" * 60)
    for column in df.columns:
        print(f"{column}: {df[column].dtype}")

    print("\nCASE STATUS")
    print("-" * 60)
    print(df["case_status"].value_counts(dropna=False))

    print("\nCASE TYPE")
    print("-" * 60)
    print(df["case_type"].value_counts(dropna=False))

    print("\nCASE CATEGORY")
    print("-" * 60)
    print(df["case_category"].value_counts(dropna=False))

    print("\nCASE NATURE")
    print("-" * 60)
    print(df["case_nature"].value_counts(dropna=False))

    numeric_columns = [
        "case_age_days",
        "hearing_count_so_far",
        "days_since_last_hearing",
        "actual_case_duration_days",
    ]

    print("\nNUMERIC FEATURES")
    print("-" * 60)
    print(df[numeric_columns].describe().T)

    print("\nCORRELATION WITH ACTUAL CASE DURATION")
    print("-" * 60)

    for column in [
        "case_age_days",
        "hearing_count_so_far",
        "days_since_last_hearing",
    ]:
        correlation = df[column].corr(
            df["actual_case_duration_days"]
        )
        print(f"{column}: {correlation:.4f}")

    print("\nLONG-DURATION CASES")
    print("-" * 60)

    for threshold in [180, 365, 730]:
        count = (
            df["actual_case_duration_days"] >= threshold
        ).sum()

        percentage = count / len(df) * 100

        print(
            f">= {threshold} days: "
            f"{count} snapshots ({percentage:.2f}%)"
        )

    print("\nHIGH-AGE SNAPSHOTS")
    print("-" * 60)

    for threshold in [180, 365, 730]:
        count = (
            df["case_age_days"] >= threshold
        ).sum()

        percentage = count / len(df) * 100

        print(
            f"Age >= {threshold} days: "
            f"{count} snapshots ({percentage:.2f}%)"
        )

    print("\nHEARING DELAY")
    print("-" * 60)

    for threshold in [30, 60, 90, 180]:
        count = (
            df["days_since_last_hearing"] >= threshold
        ).sum()

        percentage = count / len(df) * 100

        print(
            f"Delay >= {threshold} days: "
            f"{count} snapshots ({percentage:.2f}%)"
        )

    print("\nTARGET SAFETY CHECK")
    print("-" * 60)

    print(
        "actual_case_duration_days is FUTURE information "
        "relative to a snapshot."
    )

    print(
        "Therefore it must NOT be used as an input feature "
        "for a production prioritization model."
    )

    print(
        "It may only be used retrospectively to evaluate "
        "whether a prioritization signal corresponds to "
        "eventual case duration."
    )


if __name__ == "__main__":
    main()