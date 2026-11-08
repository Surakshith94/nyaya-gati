class EarlyWarningService:

    def assess(
        self,
        *,
        case_age_days: int,
        predicted_remaining_days: float,
        days_since_last_hearing: int,
        hearing_count: int,
    ) -> dict:

        warnings = []

        if case_age_days >= 730:
            warnings.append("Case has been pending for more than 2 years.")

        if predicted_remaining_days >= 180:
            warnings.append(
                "Predicted remaining duration is more than 6 months."
            )

        if days_since_last_hearing >= 60:
            warnings.append(
                "No hearing has occurred for more than 60 days."
            )

        if hearing_count >= 10:
            warnings.append(
                "Case has already had 10 or more hearings."
            )

        if len(warnings) >= 3:
            risk_level = "HIGH"
        elif len(warnings) >= 1:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        return {
            "risk_level": risk_level,
            "warnings": warnings,
            "warning_count": len(warnings),
        }