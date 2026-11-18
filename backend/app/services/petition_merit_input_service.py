from dataclasses import dataclass


@dataclass
class PetitionMeritInputs:
    legal_relevance: float
    factual_clarity: float
    public_interest: float
    procedural_completeness: float


class PetitionMeritInputService:
    """
    Derives merit inputs from structured petition evidence.

    No arbitrary manually supplied 0-1 merit values are accepted.
    Each factor is derived from explicitly supplied petition information.
    """

    def calculate(
        self,
        *,
        legal_provisions: str | None,
        legal_grounds: str | None,
        legal_precedents: str | None,
        factual_statement: str | None,
        supporting_documents: str | None,
        affected_people_count: int | None,
        public_service_impact: bool | None,
        public_safety_impact: bool | None,
        public_resource_environment_impact: bool | None,
    ) -> PetitionMeritInputs:

        legal_relevance = self._legal_relevance(
            legal_provisions,
            legal_grounds,
            legal_precedents,
        )

        factual_clarity = self._factual_clarity(
            factual_statement,
            supporting_documents,
        )

        public_interest = self._public_interest(
            affected_people_count,
            public_service_impact,
            public_safety_impact,
            public_resource_environment_impact,
        )

        procedural_completeness = self._procedural_completeness(
            legal_provisions,
            legal_grounds,
            factual_statement,
            supporting_documents,
        )

        return PetitionMeritInputs(
            legal_relevance=legal_relevance,
            factual_clarity=factual_clarity,
            public_interest=public_interest,
            procedural_completeness=procedural_completeness,
        )

    @staticmethod
    def _legal_relevance(
        legal_provisions: str | None,
        legal_grounds: str | None,
        legal_precedents: str | None,
    ) -> float:
        fields = [
            legal_provisions,
            legal_grounds,
            legal_precedents,
        ]

        present = sum(
            1
            for value in fields
            if value and value.strip()
        )

        return present / len(fields)

    @staticmethod
    def _factual_clarity(
        factual_statement: str | None,
        supporting_documents: str | None,
    ) -> float:
        fields = [
            factual_statement,
            supporting_documents,
        ]

        present = sum(
            1
            for value in fields
            if value and value.strip()
        )

        return present / len(fields)

    @staticmethod
    def _public_interest(
        affected_people_count: int | None,
        public_service_impact: bool | None,
        public_safety_impact: bool | None,
        public_resource_environment_impact: bool | None,
    ) -> float:
        score = 0.0

        if affected_people_count is not None and affected_people_count > 0:
            score += 1.0

        if public_service_impact is True:
            score += 1.0

        if public_safety_impact is True:
            score += 1.0

        if public_resource_environment_impact is True:
            score += 1.0

        return score / 4.0

    @staticmethod
    def _procedural_completeness(
        legal_provisions: str | None,
        legal_grounds: str | None,
        factual_statement: str | None,
        supporting_documents: str | None,
    ) -> float:
        fields = [
            legal_provisions,
            legal_grounds,
            factual_statement,
            supporting_documents,
        ]

        present = sum(
            1
            for value in fields
            if value and value.strip()
        )

        return present / len(fields)