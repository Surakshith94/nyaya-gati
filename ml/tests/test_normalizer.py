from ml.ingestion.normalizer import normalize_case


def test_njdg_case_normalization():
    record = {
        "CNR": "KABC010000012026",
        "State": "Karnataka",
        "District": "Bengaluru",
        "Establishment": "Test Court",
        "Case Number": "CIV/123/2026",
        "Cause Title": "Example v Example",
        "Registration Date": "15/01/2026",
        "Next Date": "20/10/2026",
        "Pending Since": "15/01/2026",
    }

    case = normalize_case(record, "NJDG")

    assert case.source == "NJDG"
    assert case.cnr == "KABC010000012026"
    assert case.state == "Karnataka"
    assert case.civil_criminal is None
    assert case.registration_date.year == 2026