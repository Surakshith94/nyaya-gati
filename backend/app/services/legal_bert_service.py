from pathlib import Path

import joblib


BASE_DIR = Path(__file__).resolve().parents[3]

MODEL_PATH = (
    BASE_DIR
    / "ml"
    / "models"
    / "classification"
    / "legal_bert_logistic.joblib"
)

DEFAULT_CHECKPOINT = "nlpaueb/legal-bert-base-uncased"


class LegalBertService:
    def __init__(
        self,
        model_path: Path = MODEL_PATH,
    ):
        if not model_path.exists():
            raise FileNotFoundError(
                f"Legal-BERT classifier not found: {model_path}"
            )

        artifact = joblib.load(model_path)

        self.classifier = artifact["classifier"]
        self.checkpoint = artifact.get(
            "checkpoint",
            DEFAULT_CHECKPOINT,
        )
        self.hidden_size = int(
            artifact.get("hidden_size", 768)
        )
        self.max_length = int(
            artifact.get("max_length", 512)
        )
        self.pooling = artifact.get(
            "pooling",
            "attention_mask_mean",
        )

        self.device = None
        self.tokenizer = None
        self.model = None
        self._loaded = False

    def _ensure_loaded(self):
        import os
        if os.getenv("DISABLE_HEAVY_BERT", "").lower() in ("1", "true", "yes"):
            raise RuntimeError("Legal-BERT heavy model is disabled on this instance.")
        if self._loaded:
            return
                
        self._torch = torch
        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )
        self.tokenizer = AutoTokenizer.from_pretrained(
            self.checkpoint
        )
        self.model = AutoModel.from_pretrained(
            self.checkpoint
        )
        self.model.to(self.device)
        self.model.eval()
        self._loaded = True

    def _embed(self, text: str):
        self._ensure_loaded()
        encoded = self.tokenizer(
            [text],
            padding=True,
            truncation=True,
            max_length=self.max_length,
            return_tensors="pt",
        )

        encoded = {
            key: value.to(self.device)
            for key, value in encoded.items()
        }

        with self._torch.no_grad():
            outputs = self.model(**encoded)

        hidden_states = outputs.last_hidden_state
        attention_mask = encoded["attention_mask"]

        mask = attention_mask.unsqueeze(-1).expand(
            hidden_states.size()
        ).float()

        masked_embeddings = hidden_states * mask

        summed = masked_embeddings.sum(dim=1)
        counts = mask.sum(dim=1).clamp(min=1e-9)

        embedding = summed / counts

        return embedding.detach().cpu().numpy()

    def predict(self, text: str) -> dict:
        if text is None or not str(text).strip():
            raise ValueError(
                "Case text is required for Legal-BERT detection."
            )

        text = str(text)

        embedding = self._embed(text)

        probability = float(
            self.classifier.predict_proba(embedding)[0][1]
        )

        probability = max(
            0.0,
            min(1.0, probability),
        )

        if probability >= 0.80:
            classification = "HIGH_RISK"
        elif probability >= 0.50:
            classification = "REVIEW_REQUIRED"
        else:
            classification = "LOW_RISK"

        if classification == "HIGH_RISK":
            explanation = (
                "The Legal-BERT semantic classifier estimates a high "
                "probability that the case belongs to the "
                "frivolous/abusive category. Judicial or administrative "
                "review is required before any adverse action."
            )
        elif classification == "REVIEW_REQUIRED":
            explanation = (
                "The Legal-BERT semantic classifier identifies a "
                "meaningful frivolous/abusive-case risk. Human review "
                "is recommended before making any case-level "
                "determination."
            )
        else:
            explanation = (
                "The Legal-BERT semantic classifier estimates a low "
                "probability of frivolous/abusive classification."
            )

        return {
            "frivolous_probability": round(
                probability,
                4,
            ),
            "classification": classification,
            "review_required": classification != "LOW_RISK",
            "human_oversight_required": True,
            "explanation": explanation,
            "model": "legal_bert",
        }
