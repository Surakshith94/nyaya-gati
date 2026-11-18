class PreMeritUrgencyService:
    """
    Calculates the initial urgency factor U_i required by the
    submitted merit formula before the merit score M_i exists.

    The calculation uses only case-derived urgency indicators:
    A = case age
    D = hearing delay
    H = hearing frequency
    R = predicted remaining duration
    """

    def calculate(
        self,
        case_age_days: int,
        days_since_last_hearing: int,
        hearing_count: int,
        predicted_remaining_days: float,
    ) -> float:
        case_age_score = min(case_age_days / 1825, 1.0)

        hearing_delay_score = min(
            days_since_last_hearing / 180, 1.0
        )

        hearing_frequency_score = max(
            0.0,
            1.0 - min(hearing_count / 20, 1.0),
        )

        remaining_score = min(
            predicted_remaining_days / 365, 1.0
        )

        urgency = (
            0.20 * case_age_score
            + 0.25 * hearing_delay_score
            + 0.10 * hearing_frequency_score
            + 0.20 * remaining_score
        ) / 0.75

        return round(min(max(urgency, 0.0), 1.0), 4)
