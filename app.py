import math
import os
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from werkzeug.exceptions import BadRequest, RequestEntityTooLarge, UnsupportedMediaType
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor


BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "airfoil_self_noise.csv"
FEATURE_COLUMNS = [
    "frequency",
    "attack-angle",
    "chord-length",
    "free-stream-velocity",
    "suction-side-displacement-thickness",
]
TARGET_COLUMN = "scaled-sound-pressure"
FEATURE_INFO = [
    ("frequency", "Frequency", "Hz"),
    ("attack-angle", "Angle of attack", "deg"),
    ("chord-length", "Chord length", "m"),
    ("free-stream-velocity", "Free-stream velocity", "m/s"),
    ("suction-side-displacement-thickness", "Displacement thickness", "m"),
]


def load_model():
    if not DATA_PATH.is_file():
        raise FileNotFoundError(
            f"Dataset not found at {DATA_PATH}. See the project README for setup."
        )

    data = pd.read_csv(DATA_PATH)
    expected_columns = FEATURE_COLUMNS + [TARGET_COLUMN]
    missing_columns = [column for column in expected_columns if column not in data]
    if missing_columns:
        raise ValueError(f"Dataset is missing required columns: {missing_columns}")

    features = data[FEATURE_COLUMNS]
    target = data[TARGET_COLUMN]
    x_train, x_test, y_train, y_test = train_test_split(
        features, target, test_size=0.2, random_state=42
    )
    model = DecisionTreeRegressor(random_state=42)
    model.fit(x_train, y_train)

    predictions = model.predict(x_test)
    mse = mean_squared_error(y_test, predictions)
    metadata = {
        "features": [
            {
                "key": key,
                "label": label,
                "unit": unit,
                "min": float(data[key].min()),
                "max": float(data[key].max()),
                "default": float(data[key].iloc[0]),
            }
            for key, label, unit in FEATURE_INFO
        ],
        "metrics": {
            "mae": float(mean_absolute_error(y_test, predictions)),
            "rmse": float(math.sqrt(mse)),
            "r2": float(r2_score(y_test, predictions)),
        },
        "model": "Decision Tree Regressor",
        "observations": int(len(data)),
    }
    return model, metadata


MODEL, METADATA = load_model()


app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 8192
application = app


@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/styles.css")
def styles():
    return send_from_directory(BASE_DIR, "styles.css")


@app.get("/app.js")
def frontend_script():
    return send_from_directory(BASE_DIR, "app.js")


@app.get("/api/metadata")
def metadata():
    return jsonify(METADATA)


@app.post("/api/predict")
def predict():
    if request.content_length is None or request.content_length <= 0:
        return jsonify(error="Request body must not be empty."), 400

    try:
        payload = request.get_json()
    except (BadRequest, UnsupportedMediaType):
        return jsonify(error="Request body must be valid JSON."), 400

    if not isinstance(payload, dict) or set(payload) != set(FEATURE_COLUMNS):
        return jsonify(error="Provide exactly one numeric value for each input feature."), 400

    values = {}
    for feature in FEATURE_COLUMNS:
        value = payload[feature]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return jsonify(error=f"{feature} must be a number."), 400
        if not math.isfinite(value):
            return jsonify(error=f"{feature} must be finite."), 400
        limits = next(item for item in METADATA["features"] if item["key"] == feature)
        if value < limits["min"] or value > limits["max"]:
            return jsonify(
                error=(
                    f"{feature} must be between {limits['min']} and "
                    f"{limits['max']} for this dataset."
                )
            ), 400
        values[feature] = float(value)

    prediction = MODEL.predict(pd.DataFrame([values], columns=FEATURE_COLUMNS))[0]
    return jsonify(prediction_db=float(prediction), model=METADATA["model"])


@app.errorhandler(RequestEntityTooLarge)
def request_too_large(_error):
    return jsonify(error="Request body must not exceed 8192 bytes."), 413


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"Airfoil noise predictor running at http://127.0.0.1:{port}")
    app.run(host="127.0.0.1", port=port, threaded=True)
