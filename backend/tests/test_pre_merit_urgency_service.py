from backend.app.services.pre_merit_urgency_service import (
    PreMeritUrgencyService,
)


def test_pre_merit_urgency_returns_zero_for_zero_inputs():
    service = PreMeritUrgencyService()

    result = service.calculate(
        case_age_days=0,
        days_since_last_hearing=0,
        hearing_count=20,
        predicted_remaining_days=0,
    )

    assert result == 0.0


def test_pre_merit_urgency_returns_one_for_maximum_inputs():
    service = PreMeritUrgencyService()

    result = service.calculate(
        case_age_days=1825,
        days_since_last_hearing=180,
        hearing_count=0,
        predicted_remaining_days=365,
    )

    assert result == 1.0


def test_pre_merit_urgency_uses_actual_case_indicators():
    service = PreMeritUrgencyService()

    result = service.calculate(
        case_age_days=730,
        days_since_last_hearing=90,
        hearing_count=5,
        predicted_remaining_days=180,
    )

    assert 0.0 < result < 1.0
