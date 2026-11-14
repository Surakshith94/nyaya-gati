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
    "hearing_rate_per_100_days",
    "average_hearing_interval_days",
    "recent_hearing_interval_days",
    "hearing_count_per_100_days",
    "recent_interval_ratio",
    "hearing_interval_trend",
    "hearing_count_age_interaction",
]


def build_xkdr_hearing_snapshots(
    matters: pd.DataFrame,
    hearings: pd.DataFrame,
) -> pd.DataFrame:
    matters = matters.copy()
    hearings = hearings.copy()

    matters["filing_date"] = pd.to_datetime(
        matters["filing_date"],
        errors="coerce",
    )

    matters["disposal_date"] = pd.to_datetime(
        matters["disposal_date"],
        errors="coerce",
    )

    hearings["hearing_date"] = pd.to_datetime(
        hearings["hearing_date"],
        errors="coerce",
    )

    # Only historically disposed cases can provide the final target.
    matters = matters.dropna(
        subset=["filing_date", "disposal_date"]
    ).copy()

    matters["actual_case_duration_days"] = (
        matters["disposal_date"] - matters["filing_date"]
    ).dt.days

    matters = matters[
        matters["actual_case_duration_days"] >= 0
    ].copy()

    # Keep only hearings belonging to valid historical cases.
    hearings = hearings.merge(
        matters[
            [
                "filing_no",
                "filing_date",
                "disposal_date",
                "actual_case_duration_days",
            ]
        ],
        on="filing_no",
        how="inner",
    )

    hearings = hearings.dropna(
        subset=["hearing_date"]
    ).copy()

    # Remove exact duplicate hearing records from the snapshot timeline.
    # Raw data remains untouched.
    hearings = hearings.drop_duplicates().copy()

    # Only hearings occurring between filing and disposal
    # are valid historical prediction points.
    hearings = hearings[
        (hearings["hearing_date"] >= hearings["filing_date"])
        & (hearings["hearing_date"] <= hearings["disposal_date"])
    ].copy()

    hearings = hearings.sort_values(
        ["filing_no", "hearing_date"]
    )

    snapshots = []

    for filing_no, case_hearings in hearings.groupby(
        "filing_no",
        sort=False,
    ):
        case = matters[
            matters["filing_no"] == filing_no
        ].iloc[0]

        previous_hearing = None
        hearing_intervals = []

        for hearing_number, (_, hearing) in enumerate(
            case_hearings.iterrows(),
            start=1,
        ):
            snapshot_date = hearing["hearing_date"]

            if previous_hearing is None:
                days_since_last_hearing = 0
            else:
                days_since_last_hearing = (
                    snapshot_date - previous_hearing
                ).days
                hearing_intervals.append(days_since_last_hearing)

            case_age_days = (
                snapshot_date - case["filing_date"]
            ).days

            if case_age_days > 0:
                hearing_rate_per_100_days = (
                    hearing_number / case_age_days
                ) * 100
            else:
                hearing_rate_per_100_days = float(hearing_number)

            if hearing_intervals:
                average_hearing_interval_days = (
                    sum(hearing_intervals)
                    / len(hearing_intervals)
                )
            else:
                average_hearing_interval_days = 0.0

            recent_hearing_interval_days = (
                days_since_last_hearing
            )

            # Additional temporal progression features.
            hearing_count_per_100_days = (
                hearing_number / max(case_age_days, 1)
            ) * 100

            if average_hearing_interval_days > 0:
                recent_interval_ratio = (
                    recent_hearing_interval_days
                    / average_hearing_interval_days
                )
            else:
                recent_interval_ratio = 0.0

            if len(hearing_intervals) >= 2:
                previous_interval = hearing_intervals[-2]
                current_interval = hearing_intervals[-1]
                hearing_interval_trend = (
                    current_interval - previous_interval
                )
            else:
                hearing_interval_trend = 0.0
                
            hearing_count_age_interaction = (
                hearing_number * case_age_days
            )

            snapshots.append({
                "filing_no": filing_no,
                "snapshot_date": snapshot_date,
                "case_type": case["case_typology"],
                "case_category": case["case_category"],
                "case_status": case["case_status"],
                "case_nature": case["case_nature"],
                "case_age_days": case_age_days,
                "hearing_count_so_far": hearing_number,
                "days_since_last_hearing": days_since_last_hearing,
                "has_hearings": True,
                "hearing_rate_per_100_days": hearing_rate_per_100_days,
                "average_hearing_interval_days": average_hearing_interval_days,
                "recent_hearing_interval_days": recent_hearing_interval_days,
                "hearing_count_per_100_days": hearing_count_per_100_days,
                "recent_interval_ratio": recent_interval_ratio,
                "hearing_interval_trend": hearing_interval_trend,
                "hearing_count_age_interaction": (
                    hearing_count_age_interaction
                ),
                "actual_case_duration_days": (
                    case["actual_case_duration_days"]
                ),
            })

            previous_hearing = snapshot_date

    return pd.DataFrame(
        snapshots,
        columns=SNAPSHOT_COLUMNS,
    )