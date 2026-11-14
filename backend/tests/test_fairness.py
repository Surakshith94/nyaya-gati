
import pytest

from backend.app.services.fairness_service import FairnessService


def test_disparate_impact_calculation():
    service = FairnessService()

    result = service.calculate_disparate_impact(
        protected_positive_rate=0.60,
        reference_positive_rate=0.80,
    )

    assert result == pytest.approx(0.75)


def test_disparate_impact_alert():
    service = FairnessService()

    assert service.get_alert(0.75) is True
    assert service.get_alert(0.80) is False
    assert service.get_alert(0.90) is False
    
def test_demographic_breakdown():
    service = FairnessService()

    result = service.calculate_demographic_breakdown(
        groups=[
            {
                "group_name": "Reference",
                "sample_count": 100,
                "positive_count": 80,
            },
            {
                "group_name": "Protected",
                "sample_count": 100,
                "positive_count": 60,
            },
        ]
    )

    assert result["reference_group"] == "Reference"
    assert result["groups"][0]["positive_rate"] == 0.8
    assert result["groups"][0]["disparate_impact"] == 1.0
    assert result["groups"][0]["alert"] is False

    assert result["groups"][1]["positive_rate"] == 0.6
    assert result["groups"][1]["disparate_impact"] == 0.75
    assert result["groups"][1]["alert"] is True
    assert result["overall_alert"] is True


def test_demographic_breakdown_rejects_single_group():
    service = FairnessService()

    with pytest.raises(ValueError):
        service.calculate_demographic_breakdown(
            groups=[
                {
                    "group_name": "Reference",
                    "sample_count": 100,
                    "positive_count": 80,
                }
            ]
        )