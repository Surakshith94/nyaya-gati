from dataclasses import dataclass

from backend.app.models.case import Case
from backend.app.models.document import Document


PUBLIC_INTEREST_CATEGORIES = {
    "PIL",
    "PUBLIC_INTEREST",
    "PUBLIC INTEREST",
    "CONSTITUTIONAL",
    "WRIT",
    "ENVIRONMENTAL",
    "PUBLIC_SAFETY",
}


@dataclass
class CaseMeritInputs:
    legal_relevance: float
    factual_clarity: float
    public_interest: float
    procedural_completeness: float


class CaseMeritInputService:
    """
    Derives deterministic [0, 1] merit inputs from persisted case records
    and attached documents when no petition exists.

    These are deterministic record/completeness proxies, not ML predictions.
    """

    def calculate(
        self,
        *,
        case: Case,
        documents: list[Document],
    ) -> CaseMeritInputs:
        return CaseMeritInputs(
            legal_relevance=self._legal_relevance(case, documents),
            factual_clarity=self._factual_clarity(case, documents),
            public_interest=self._public_interest(case),
            procedural_completeness=self._procedural_completeness(
                case,
                documents,
            ),
        )

    @staticmethod
    def _has_text(value: str | None) -> bool:
        return bool(value and value.strip())

    def _legal_relevance(
        self,
        case: Case,
        documents: list[Document],
    ) -> float:
        checks = [
            self._has_text(case.case_type),
            self._has_text(case.category),
            len(documents) > 0,
        ]
        return round(sum(checks) / len(checks), 4)

    def _factual_clarity(
        self,
        case: Case,
        documents: list[Document],
    ) -> float:
        has_extracted_text = any(
            doc.extraction_status == "COMPLETED"
            and self._has_text(doc.extracted_text)
            for doc in documents
        )
        checks = [
            self._has_text(case.description),
            len(documents) > 0,
            has_extracted_text,
        ]
        return round(sum(checks) / len(checks), 4)

    def _public_interest(self, case: Case) -> float:
        score = 0.0

        if (
            self._has_text(case.case_type)
            and case.case_type.strip().upper() == "CRIMINAL"
        ):
            score += 1.0

        if (
            self._has_text(case.category)
            and case.category.strip().upper() in PUBLIC_INTEREST_CATEGORIES
        ):
            score += 1.0

        return round(score / 2.0, 4)

    def _procedural_completeness(
        self,
        case: Case,
        documents: list[Document],
    ) -> float:
        checks = [
            self._has_text(case.case_number),
            self._has_text(case.case_type),
            self._has_text(case.category),
            self._has_text(case.description),
            case.filing_date is not None,
            len(documents) > 0,
        ]
        return round(sum(checks) / len(checks), 4)
