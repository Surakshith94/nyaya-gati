class FairnessService:

    def calculate_disparate_impact(
        self,
        protected_positive_rate: float,
        reference_positive_rate: float,
    ) -> float:
        if reference_positive_rate == 0:
            raise ValueError("Reference positive rate cannot be zero")

        return protected_positive_rate / reference_positive_rate

    def get_alert(
        self,
        disparate_impact: float,
    ) -> bool:
        return disparate_impact < 0.80