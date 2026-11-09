import joblib
import pandas as pd
import matplotlib.pyplot as plt

from pathlib import Path

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    ConfusionMatrixDisplay,
    roc_curve,
)


MODEL_DIR = Path("ml/models/classification")

TEST_PATH = Path(
    "data/processed/classification/leakage_safe_splits/test.parquet"
)

OUTPUT_DIR = Path(
    "data/processed/classification/final_evaluation"
)


MODELS = {
    "Logistic Regression":
        MODEL_DIR / "logistic_regression_leakage_safe.joblib",

    "SVM":
        MODEL_DIR / "svm_leakage_safe.joblib",

    "Random Forest":
        MODEL_DIR / "random_forest_leakage_safe.joblib",

    "XGBoost":
        MODEL_DIR / "xgboost_leakage_safe.joblib",
}


def evaluate_model(model, X, y):
    predictions = model.predict(X)
    probabilities = model.predict_proba(X)[:, 1]

    metrics = {
        "Accuracy": accuracy_score(y, predictions),
        "Precision": precision_score(
            y, predictions, zero_division=0
        ),
        "Recall": recall_score(
            y, predictions, zero_division=0
        ),
        "F1": f1_score(
            y, predictions, zero_division=0
        ),
        "ROC-AUC": roc_auc_score(
            y, probabilities
        ),
    }

    return predictions, probabilities, metrics


def main():
    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    test = pd.read_parquet(TEST_PATH)

    X = test["masked_text"]
    y = test["label"]

    all_metrics = []
    evaluations = {}

    for name, model_path in MODELS.items():
        print(f"Evaluating {name}...")

        model = joblib.load(model_path)

        predictions, probabilities, metrics = evaluate_model(
            model,
            X,
            y,
        )

        all_metrics.append(
            {
                "Model": name,
                **metrics,
            }
        )

        evaluations[name] = {
            "predictions": predictions,
            "probabilities": probabilities,
        }

    # ---------------------------------------------------------
    # METRICS TABLE
    # ---------------------------------------------------------

    metrics_df = pd.DataFrame(all_metrics)

    metric_columns = [
        "Accuracy",
        "Precision",
        "Recall",
        "F1",
        "ROC-AUC",
    ]

    metrics_df[metric_columns] = metrics_df[
        metric_columns
    ].round(4)

    metrics_path = OUTPUT_DIR / "model_metrics.csv"

    metrics_df.to_csv(
        metrics_path,
        index=False,
    )

    print()
    print("FINAL MODEL METRICS")
    print(
        metrics_df.to_string(index=False)
    )

    # ---------------------------------------------------------
    # CONFUSION MATRICES
    # ---------------------------------------------------------

    fig, axes = plt.subplots(
        2,
        2,
        figsize=(12, 10),
    )

    axes = axes.ravel()

    for ax, (name, evaluation) in zip(
        axes,
        evaluations.items(),
    ):
        matrix = confusion_matrix(
            y,
            evaluation["predictions"],
        )

        display = ConfusionMatrixDisplay(
            confusion_matrix=matrix,
            display_labels=[
                "Genuine",
                "Frivolous/Abusive",
            ],
        )

        display.plot(
            ax=ax,
            values_format="d",
            colorbar=False,
        )

        ax.set_title(name)

    fig.suptitle(
        "Confusion Matrices for Leakage-Safe Classification",
        fontsize=14,
    )

    fig.tight_layout()

    confusion_path = (
        OUTPUT_DIR / "confusion_matrices.png"
    )

    fig.savefig(
        confusion_path,
        dpi=300,
        bbox_inches="tight",
    )

    plt.close(fig)

    # ---------------------------------------------------------
    # ROC CURVES
    # ---------------------------------------------------------

    plt.figure(
        figsize=(10, 7)
    )

    for name, evaluation in evaluations.items():
        fpr, tpr, _ = roc_curve(
            y,
            evaluation["probabilities"],
        )

        auc = roc_auc_score(
            y,
            evaluation["probabilities"],
        )

        plt.plot(
            fpr,
            tpr,
            label=f"{name} (AUC = {auc:.4f})",
        )

    plt.plot(
        [0, 1],
        [0, 1],
        linestyle="--",
        label="Random classifier",
    )

    plt.xlabel(
        "False Positive Rate"
    )

    plt.ylabel(
        "True Positive Rate"
    )

    plt.title(
        "ROC Curves for Leakage-Safe Classification"
    )

    plt.legend(
        loc="lower right"
    )

    plt.grid(
        True,
        alpha=0.3,
    )

    roc_path = (
        OUTPUT_DIR / "roc_curves.png"
    )

    plt.savefig(
        roc_path,
        dpi=300,
        bbox_inches="tight",
    )

    plt.close()

    print()
    print("FINAL EVALUATION CREATED")
    print(
        f"Metrics: {metrics_path}"
    )
    print(
        f"Confusion matrices: {confusion_path}"
    )
    print(
        f"ROC curves: {roc_path}"
    )


if __name__ == "__main__":
    main()