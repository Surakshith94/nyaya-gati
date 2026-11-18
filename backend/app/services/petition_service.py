from sqlalchemy.orm import Session

from backend.app.models.petition import Petition


class PetitionService:
    def create_petition(
        self,
        db: Session,
        case_id,
        petition_number: str,
        petition_type: str,
        title: str,
        description: str | None,
        legal_provisions: str | None = None,
        legal_grounds: str | None = None,
        legal_precedents: str | None = None,
        factual_statement: str | None = None,
        supporting_documents: str | None = None,
        affected_people_count: int | None = None,
        public_service_impact: bool | None = None,
        public_safety_impact: bool | None = None,
        public_resource_environment_impact: bool | None = None,
    ) -> Petition:
        petition = Petition(
            case_id=case_id,
            petition_number=petition_number,
            petition_type=petition_type,
            title=title,
            description=description,
            legal_provisions=legal_provisions,
            legal_grounds=legal_grounds,
            legal_precedents=legal_precedents,
            factual_statement=factual_statement,
            supporting_documents=supporting_documents,
            affected_people_count=affected_people_count,
            public_service_impact=public_service_impact,
            public_safety_impact=public_safety_impact,
            public_resource_environment_impact=public_resource_environment_impact,
            status="SUBMITTED",
        )

        db.add(petition)
        db.commit()
        db.refresh(petition)

        return petition

    def get_petition(
        self,
        db: Session,
        petition_id,
    ) -> Petition | None:
        return db.get(Petition, petition_id)

    def list_petitions_for_case(
        self,
        db: Session,
        case_id,
    ) -> list[Petition]:
        return (
            db.query(Petition)
            .filter(Petition.case_id == case_id)
            .order_by(Petition.created_at.asc())
            .all()
        )

    def update_petition(
        self,
        db: Session,
        petition: Petition,
        petition_type: str | None,
        title: str | None,
        description: str | None,
        status: str | None,
        rejection_reason: str | None,
    ) -> Petition:
        if petition_type is not None:
            petition.petition_type = petition_type

        if title is not None:
            petition.title = title

        if description is not None:
            petition.description = description

        if status is not None:
            petition.status = status

        if rejection_reason is not None:
            petition.rejection_reason = rejection_reason

        db.commit()
        db.refresh(petition)

        return petition

    def resubmit_petition(
        self,
        db: Session,
        petition: Petition,
    ) -> Petition:
        if petition.status != "REJECTED":
            raise ValueError("Only rejected petitions can be resubmitted")

        if petition.resubmission_count >= 2:
            raise ValueError("Maximum resubmission limit reached")

        petition.resubmission_count += 1
        petition.status = "SUBMITTED"
        petition.rejection_reason = None

        db.commit()
        db.refresh(petition)

        return petition