import json
import math
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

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


class AppHandler(BaseHTTPRequestHandler):
    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/metadata":
            self.send_json(METADATA)
            return

        static_files = {
            "/": ("index.html", "text/html; charset=utf-8"),
            "/styles.css": ("styles.css", "text/css; charset=utf-8"),
            "/app.js": ("app.js", "text/javascript; charset=utf-8"),
        }
        if path not in static_files:
            self.send_error(404, "Not found")
            return

        filename, content_type = static_files[path]
        body = (BASE_DIR / filename).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if urlparse(self.path).path != "/api/predict":
            self.send_error(404, "Not found")
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            if content_length <= 0 or content_length > 8192:
                self.send_json({"error": "Request body must be between 1 and 8192 bytes."}, 400)
                return

            payload = json.loads(self.rfile.read(content_length))
            if not isinstance(payload, dict) or set(payload) != set(FEATURE_COLUMNS):
                self.send_json(
                    {"error": "Provide exactly one numeric value for each input feature."},
                    400,
                )
                return

            values = {}
            for feature in FEATURE_COLUMNS:
                value = payload[feature]
                if isinstance(value, bool) or not isinstance(value, (int, float)):
                    self.send_json({"error": f"{feature} must be a number."}, 400)
                    return
                if not math.isfinite(value):
                    self.send_json({"error": f"{feature} must be finite."}, 400)
                    return
                limits = next(item for item in METADATA["features"] if item["key"] == feature)
                if value < limits["min"] or value > limits["max"]:
                    self.send_json(
                        {
                            "error": (
                                f"{feature} must be between {limits['min']} and "
                                f"{limits['max']} for this dataset."
                            )
                        },
                        400,
                    )
                    return
                values[feature] = float(value)

            prediction = MODEL.predict(pd.DataFrame([values], columns=FEATURE_COLUMNS))[0]
            self.send_json(
                {
                    "prediction_db": float(prediction),
                    "model": METADATA["model"],
                }
            )
        except (json.JSONDecodeError, UnicodeDecodeError):
            self.send_json({"error": "Request body must be valid JSON."}, 400)
        except (TypeError, ValueError) as error:
            self.send_json({"error": str(error)}, 400)

    def log_message(self, format_string, *args):
        print(f"{self.address_string()} - {format_string % args}")


def main():
    host = "127.0.0.1"
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), AppHandler)
    print(f"Airfoil noise predictor running at http://{host}:{port}")
    print("Press Ctrl+C to stop the server.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
