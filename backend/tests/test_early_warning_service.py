from backend.app.services.early_warning_service import EarlyWarningService


def test_no_warnings_returns_low_risk():
    service = EarlyWarningService()

    result = service.assess(
        case_age_days=100,
        predicted_remaining_days=50,
        days_since_last_hearing=10,
        hearing_count=2,
    )

    assert result["risk_level"] == "LOW"
    assert result["warning_count"] == 0
    assert result["warnings"] == []


def test_one_warning_returns_medium_risk():
    service = EarlyWarningService()

    result = service.assess(
        case_age_days=730,
        predicted_remaining_days=50,
        days_since_last_hearing=10,
        hearing_count=2,
    )

    assert result["risk_level"] == "MEDIUM"
    assert result["warning_count"] == 1
    assert len(result["warnings"]) == 1


def test_two_warnings_returns_medium_risk():
    service = EarlyWarningService()

    result = service.assess(
        case_age_days=730,
        predicted_remaining_days=180,
        days_since_last_hearing=10,
        hearing_count=2,
    )

    assert result["risk_level"] == "MEDIUM"
    assert result["warning_count"] == 2


def test_three_warnings_returns_high_risk():
    service = EarlyWarningService()

    result = service.assess(
        case_age_days=730,
        predicted_remaining_days=180,
        days_since_last_hearing=60,
        hearing_count=2,
    )

    assert result["risk_level"] == "HIGH"
    assert result["warning_count"] == 3


def test_all_four_warnings_return_high_risk():
    service = EarlyWarningService()

    result = service.assess(
        case_age_days=730,
        predicted_remaining_days=180,
        days_since_last_hearing=60,
        hearing_count=10,
    )

    assert result["risk_level"] == "HIGH"
    assert result["warning_count"] == 4
    assert len(result["warnings"]) == 4