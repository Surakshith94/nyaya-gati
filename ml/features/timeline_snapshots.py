import pandas as pd


SNAPSHOT_COLUMNS = [
    "filing_no",
    "snapshot_date",
    "case_type",
    "case_category",
    "case_status",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
    "actual_case_duration_days",
]


def build_historical_snapshots(df: pd.DataFrame) -> pd.DataFrame:
    data = df.copy()

    data["filing_date"] = pd.to_datetime(data["filing_date"], errors="coerce")
    data["disposal_date"] = pd.to_datetime(
        data["disposal_date"], errors="coerce"
    )
    data["first_hearing_date"] = pd.to_datetime(
        data["first_hearing_date"], errors="coerce"
    )
    data["last_hearing_date"] = pd.to_datetime(
        data["last_hearing_date"], errors="coerce"
    )

    # Only historically disposed cases can provide a known final duration.
    data = data.dropna(subset=["filing_date", "disposal_date"]).copy()

    data["actual_case_duration_days"] = (
        data["disposal_date"] - data["filing_date"]
    ).dt.days

    data = data[data["actual_case_duration_days"] >= 0].copy()

    snapshots = []

    for _, row in data.iterrows():
        filing_date = row["filing_date"]
        disposal_date = row["disposal_date"]

        # Use the available hearing timeline to create historical cutoffs.
        if pd.notna(row["first_hearing_date"]):
            snapshot_date = row["first_hearing_date"]

            if snapshot_date <= disposal_date:
                snapshots.append({
                    "filing_no": row["filing_no"],
                    "snapshot_date": snapshot_date,
                    "case_type": row.get("case_typology"),
                    "case_category": row.get("case_category"),
                    "case_status": row.get("case_status"),
                    "case_nature": row.get("case_nature"),
                    "case_age_days": (snapshot_date - filing_date).days,
                    "hearing_count_so_far": 1,
                    "days_since_last_hearing": 0,
                    "has_hearings": True,
                    "actual_case_duration_days": row[
                        "actual_case_duration_days"
                    ],
                })

    return pd.DataFrame(snapshots, columns=SNAPSHOT_COLUMNS)