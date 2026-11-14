import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]

CATEGORICAL_FEATURES = [
    "case_type",
    "case_category",
    "case_nature",
]

NUMERIC_FEATURES = [
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
    "hearing_rate_per_100_days",
    "average_hearing_interval_days",
    "recent_hearing_interval_days",
]

def train_total_duration_model(train_df, validation_df):
    train = train_df.copy()
    validation = validation_df.copy()

    categorical = OneHotEncoder(handle_unknown="ignore")

    preprocessor = ColumnTransformer(
        transformers=[
            ("categorical", categorical, CATEGORICAL_FEATURES),
            ("numeric", "passthrough", NUMERIC_FEATURES),
        ]
    )

    model = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=300,
                    random_state=42,
                    n_jobs=-1,
                    max_features="sqrt",
                ),
            ),
        ]
    )

    X_train = train[FEATURE_COLUMNS]
    y_train = train["target_actual_case_duration_days"]

    X_validation = validation[FEATURE_COLUMNS]
    y_validation = validation["target_actual_case_duration_days"]

    model.fit(X_train, y_train)

    predictions = model.predict(X_validation)

    metrics = {
        "mae": mean_absolute_error(y_validation, predictions),
        "rmse": mean_squared_error(y_validation, predictions) ** 0.5,
        "r2": r2_score(y_validation, predictions),
    }

    return model, metrics, predictions