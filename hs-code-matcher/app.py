"""
HS Code Matcher — Flask API
Endpoint: POST /api/hs-predict
Body:    { "description": "laptop computer with 16GB RAM" }
Returns: { "prediction": "854370", "confidence": 0.92, "low_confidence": false, "alternatives": [...] }
"""

import os
import joblib
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "hs_matcher_rf.joblib")
PORT = 5002

print("Loading HS Code Matcher model...")
pipeline = joblib.load(MODEL_PATH)
classes = pipeline.classes_
print(f"Ready. {len(classes)} HS classes loaded.")

app = Flask(__name__)
_cors_origins = os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",")
CORS(app, origins=_cors_origins)


def predict_top3(description: str) -> dict:
    proba = pipeline.predict_proba([description])[0]
    top3_idx = np.argsort(proba)[::-1][:3]

    top_code = classes[top3_idx[0]]
    top_conf = float(proba[top3_idx[0]])
    low_confidence = top_conf < 0.50

    alternatives = [
        {
            "hs_code": classes[i],
            "probability": round(float(proba[i]), 4),
            "percent": f"{float(proba[i])*100:.1f}%",
        }
        for i in top3_idx[1:]
    ]

    return {
        "prediction": top_code,
        "confidence": round(top_conf, 4),
        "confidence_percent": f"{top_conf*100:.1f}%",
        "low_confidence": low_confidence,
        "alternatives": alternatives,
    }


@app.route("/api/hs-predict", methods=["POST"])
def hs_predict():
    data = request.get_json(silent=True)
    if not data or not data.get("description"):
        return jsonify({"error": "Missing 'description' field in request body."}), 400

    description = data["description"].strip()
    if len(description) < 5:
        return jsonify({"error": "Description too short (min 5 characters)."}), 400

    result = predict_top3(description)
    return jsonify(result)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "classes": len(classes), "port": PORT})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=PORT, debug=False)
