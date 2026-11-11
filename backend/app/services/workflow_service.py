class WorkflowOptimizationService:

    def recommend(
        self,
        *,
        final_priority: str,
        risk_level: str,
        case_age_days: int,
        days_since_last_hearing: int,
        predicted_remaining_days: float,
        hearing_count: int,
    ) -> dict:

        if final_priority == "CRITICAL" or risk_level == "HIGH":
            if days_since_last_hearing >= 60:
                action = "SCHEDULE_HEARING"
                reason = (
                    "High-priority or high-risk case with a prolonged "
                    "hearing delay."
                )
            elif predicted_remaining_days >= 180:
                action = "EXPEDITE_REVIEW"
                reason = (
                    "High-priority or high-risk case with a long "
                    "predicted remaining duration."
                )
            else:
                action = "IMMEDIATE_REVIEW"
                reason = (
                    "Case requires immediate attention based on its "
                    "priority and risk."
                )

        elif final_priority == "HIGH" or risk_level == "MEDIUM":
            if days_since_last_hearing >= 30:
                action = "SCHEDULE_HEARING"
                reason = (
                    "Case has moderate-to-high priority/risk and has "
                    "experienced a significant hearing delay."
                )
            else:
                action = "PRIORITY_REVIEW"
                reason = (
                    "Case should receive priority review based on its "
                    "current priority and risk."
                )

        elif case_age_days >= 730:
            action = "AGED_CASE_REVIEW"
            reason = (
                "Case has been pending for more than two years "
                "and should be reviewed."
            )

        elif hearing_count == 0:
            action = "INITIAL_HEARING_REVIEW"
            reason = (
                "Case has no recorded hearings and should be reviewed "
                "for initial hearing scheduling."
            )

        else:
            action = "ROUTINE_REVIEW"
            reason = (
                "Case does not currently require urgent workflow "
                "intervention."
            )

        return {
            "recommended_action": action,
            "reason": reason,
        }

    def rank_queue(
        self,
        *,
        cases: list[dict],
    ) -> list[dict]:
        priority_weights = {
            "CRITICAL": 1.00,
            "HIGH": 0.75,
            "MODERATE": 0.50,
            "LOW": 0.25,
        }

        risk_weights = {
            "HIGH": 1.00,
            "MEDIUM": 0.50,
            "LOW": 0.00,
        }

        ranked_cases = []

        for case in cases:
            priority_score = priority_weights.get(
                case["final_priority"],
                0.0,
            )

            risk_score = risk_weights.get(
                case["risk_level"],
                0.0,
            )

            queue_score = (
                (case["urgency_score"] * 0.40)
                + (case["merit_score"] * 0.25)
                + (priority_score * 0.20)
                + (risk_score * 0.15)
            )

            ranked_cases.append(
                {
                    **case,
                    "queue_score": round(
                        queue_score,
                        4,
                    ),
                }
            )

        ranked_cases.sort(
            key=lambda case: (
                case["queue_score"],
                case["urgency_score"],
                case["merit_score"],
            ),
            reverse=True,
        )

        for rank, case in enumerate(
            ranked_cases,
            start=1,
        ):
            case["rank"] = rank

        return ranked_cases