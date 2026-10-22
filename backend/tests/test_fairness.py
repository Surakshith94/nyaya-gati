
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