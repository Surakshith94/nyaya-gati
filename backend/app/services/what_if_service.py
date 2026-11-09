class WhatIfService:

    def compare(
        self,
        *,
        current_merit_score: float,
        current_urgency_score: float,
        new_merit_score: float,
        new_urgency_score: float,
    ) -> dict:

        current_score = (
            current_merit_score * 0.5
            + current_urgency_score * 0.5
        )

        new_score = (
            new_merit_score * 0.5
            + new_urgency_score * 0.5
        )

        if new_score >= 0.75:
            new_priority = "HIGH"
        elif new_score >= 0.50:
            new_priority = "MEDIUM"
        else:
            new_priority = "LOW"

        change = new_score - current_score

        if change > 0:
            direction = "INCREASED"
        elif change < 0:
            direction = "DECREASED"
        else:
            direction = "UNCHANGED"

        return {
            "current_score": round(current_score, 4),
            "new_score": round(new_score, 4),
            "change": round(change, 4),
            "direction": direction,
            "new_priority": new_priority,
        }