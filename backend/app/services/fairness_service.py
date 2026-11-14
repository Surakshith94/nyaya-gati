class FairnessService:

    def calculate_disparate_impact(
        self,
        protected_positive_rate: float,
        reference_positive_rate: float,
    ) -> float:
        if reference_positive_rate == 0:
            raise ValueError(
                "Reference positive rate cannot be zero"
            )

        return protected_positive_rate / reference_positive_rate

    def get_alert(
        self,
        disparate_impact: float,
    ) -> bool:
        return disparate_impact < 0.80

    def calculate_demographic_breakdown(
        self,
        groups: list[dict],
    ) -> dict:
        if len(groups) < 2:
            raise ValueError(
                "At least two demographic groups are required"
            )

        reference_group = groups[0]

        reference_sample_count = reference_group["sample_count"]
        reference_positive_count = reference_group[
            "positive_count"
        ]

        if reference_sample_count <= 0:
            raise ValueError(
                "Reference group sample count must be greater than zero"
            )

        if (
            reference_positive_count < 0
            or reference_positive_count > reference_sample_count
        ):
            raise ValueError(
                "Reference group positive count must be between "
                "zero and sample count"
            )

        reference_positive_rate = (
            reference_positive_count
            / reference_sample_count
        )

        if reference_positive_rate == 0:
            raise ValueError(
                "Reference group positive rate cannot be zero"
            )

        results = []

        for group in groups:
            sample_count = group["sample_count"]
            positive_count = group["positive_count"]

            if sample_count <= 0:
                raise ValueError(
                    "Group sample count must be greater than zero"
                )

            if (
                positive_count < 0
                or positive_count > sample_count
            ):
                raise ValueError(
                    "Positive count must be between zero and "
                    "sample count"
                )

            positive_rate = positive_count / sample_count

            disparate_impact = (
                positive_rate / reference_positive_rate
            )

            alert = self.get_alert(disparate_impact)

            results.append(
                {
                    "group_name": group["group_name"],
                    "sample_count": sample_count,
                    "positive_count": positive_count,
                    "positive_rate": round(
                        positive_rate,
                        4,
                    ),
                    "disparate_impact": round(
                        disparate_impact,
                        4,
                    ),
                    "alert": alert,
                }
            )

        return {
            "reference_group": reference_group["group_name"],
            "groups": results,
            "overall_alert": any(
                group["alert"] for group in results
            ),
        }