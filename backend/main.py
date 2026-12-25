import json
import math
import os
import sqlite3
from contextlib import asynccontextmanager, closing
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sklearn.model_selection import train_test_split


BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent
MODEL_PATH = BACKEND_DIR / "model" / "airfoil_final_model.pkl"
DATA_PATH = PROJECT_DIR / "data" / "airfoil_self_noise.csv"
METRICS_PATH = BACKEND_DIR / "data" / "metrics.json"
IMPORTANCE_PATH = BACKEND_DIR / "data" / "feature_importance.json"
DEFAULT_HISTORY_DB_PATH = (
    Path("/tmp/prediction_history.sqlite3")
    if os.environ.get("VERCEL")
    else BACKEND_DIR / "data" / "prediction_history.sqlite3"
)
HISTORY_DB_PATH = Path(
    os.environ.get("AERONOISE_HISTORY_DB_PATH", str(DEFAULT_HISTORY_DB_PATH))
)
HISTORY_LIMIT = 10
FEATURE_COLUMNS = [
    "frequency",
    "attack-angle",
    "chord-length",
    "free-stream-velocity",
    "suction-side-displacement-thickness",
]
TARGET_COLUMN = "scaled-sound-pressure"
API_FEATURES = [
    "frequency",
    "attack_angle",
    "chord_length",
    "free_stream_velocity",
    "displacement_thickness",
]
DATASET_KEYS = {
    "frequency": "frequency",
    "attack-angle": "attack_angle",
    "chord-length": "chord_length",
    "free-stream-velocity": "free_stream_velocity",
    "suction-side-displacement-thickness": "displacement_thickness",
    "scaled-sound-pressure": "scaled_sound_pressure",
}
FEATURE_LABELS = {
    "frequency": ("Frequency", "Hz"),
    "attack_angle": ("Angle of attack", "deg"),
    "chord_length": ("Chord length", "m"),
    "free_stream_velocity": ("Free-stream velocity", "m/s"),
    "displacement_thickness": ("Suction-side displacement thickness", "m"),
    "scaled_sound_pressure": ("Scaled sound pressure", "dB"),
}
CSV_FEATURE_ALIASES = {
    "frequency": ("frequency",),
    "attack_angle": ("attack_angle", "attack-angle", "angle-of-attack"),
    "chord_length": ("chord_length", "chord-length"),
    "free_stream_velocity": ("free_stream_velocity", "free-stream-velocity"),
    "displacement_thickness": (
        "displacement_thickness",
        "suction-side-displacement-thickness",
        "suction_side_displacement_thickness",
    ),
}


class PredictionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    frequency: float = Field(ge=200, le=20000)
    attack_angle: float = Field(ge=0, le=22.2)
    chord_length: float = Field(ge=0.0254, le=0.3048)
    free_stream_velocity: float = Field(ge=31.7, le=71.3)
    displacement_thickness: float = Field(ge=0.0004, le=0.0585)


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as source:
        payload = json.load(source)
    if not isinstance(payload, dict):
        raise ValueError(f"{path.name} must contain a JSON object.")
    return payload


def initialize_history_store() -> None:
    HISTORY_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(HISTORY_DB_PATH)) as connection:
        with connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS prediction_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    created_at TEXT NOT NULL DEFAULT (
                        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                    ),
                    frequency REAL NOT NULL,
                    attack_angle REAL NOT NULL,
                    chord_length REAL NOT NULL,
                    free_stream_velocity REAL NOT NULL,
                    displacement_thickness REAL NOT NULL,
                    predicted_spl REAL NOT NULL,
                    source TEXT NOT NULL DEFAULT 'single'
                )
                """
            )
            columns = {
                row[1]
                for row in connection.execute("PRAGMA table_info(prediction_history)")
            }
            if "source" not in columns:
                connection.execute(
                    "ALTER TABLE prediction_history "
                    "ADD COLUMN source TEXT NOT NULL DEFAULT 'single'"
                )


def save_prediction(payload: PredictionInput, prediction: float) -> int:
    values = [getattr(payload, feature) for feature in API_FEATURES]
    with closing(sqlite3.connect(HISTORY_DB_PATH, timeout=10)) as connection:
        with connection:
            cursor = connection.execute(
                """
                INSERT INTO prediction_history (
                    frequency,
                    attack_angle,
                    chord_length,
                    free_stream_velocity,
                    displacement_thickness,
                    predicted_spl,
                    source
                ) VALUES (?, ?, ?, ?, ?, ?, 'single')
                """,
                [*values, prediction],
            )
            return int(cursor.lastrowid)


def save_batch_predictions(
    payloads: list[PredictionInput],
    predictions: np.ndarray,
) -> None:
    rows = [
        (
            *(getattr(payload, feature) for feature in API_FEATURES),
            float(prediction),
            "batch",
        )
        for payload, prediction in zip(payloads, predictions)
    ]
    with closing(sqlite3.connect(HISTORY_DB_PATH, timeout=10)) as connection:
        with connection:
            connection.executemany(
                """
                INSERT INTO prediction_history (
                    frequency,
                    attack_angle,
                    chord_length,
                    free_stream_velocity,
                    displacement_thickness,
                    predicted_spl,
                    source
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                rows,
            )


def read_prediction_history() -> dict[str, Any]:
    with closing(sqlite3.connect(HISTORY_DB_PATH, timeout=10)) as connection:
        connection.row_factory = sqlite3.Row
        with connection:
            total = connection.execute(
                "SELECT COUNT(*) FROM prediction_history"
            ).fetchone()[0]
            rows = connection.execute(
                """
                SELECT id, created_at, frequency, attack_angle, chord_length,
                       free_stream_velocity, displacement_thickness, predicted_spl, source
                FROM prediction_history
                ORDER BY id DESC
                LIMIT ?
                """,
                (HISTORY_LIMIT,),
            ).fetchall()
    return {"total": total, "records": [dict(row) for row in rows]}


def read_batch_input(file: UploadFile) -> tuple[pd.DataFrame, list[PredictionInput]]:
    if Path(file.filename or "").suffix.casefold() != ".csv":
        raise HTTPException(status_code=400, detail="Upload a CSV file.")

    try:
        data = pd.read_csv(file.file)
    except (pd.errors.EmptyDataError, pd.errors.ParserError, UnicodeDecodeError) as error:
        raise HTTPException(status_code=400, detail=f"Unable to read the CSV: {error}") from error

    data.columns = [str(column).strip().lstrip("\ufeff") for column in data.columns]
    header_lookup = {column.casefold(): column for column in data.columns}
    source_columns: dict[str, str] = {}
    for feature, aliases in CSV_FEATURE_ALIASES.items():
        matches = [header_lookup[alias] for alias in aliases if alias in header_lookup]
        if len(matches) > 1:
            raise HTTPException(
                status_code=400,
                detail=f"CSV contains multiple columns for {feature}.",
            )
        if not matches:
            raise HTTPException(
                status_code=400,
                detail=f"CSV is missing a required feature column for {feature}.",
            )
        source_columns[feature] = matches[0]

    if data.empty:
        raise HTTPException(status_code=400, detail="The CSV contains no data rows.")

    feature_data = data[[source_columns[feature] for feature in API_FEATURES]].copy()
    feature_data.columns = API_FEATURES
    payloads: list[PredictionInput] = []
    row_errors: list[str] = []
    invalid_row_count = 0
    for row_number, values in enumerate(feature_data.to_dict(orient="records"), start=2):
        try:
            payloads.append(PredictionInput.model_validate(values))
        except ValidationError as error:
            invalid_row_count += 1
            if len(row_errors) < 10:
                details = "; ".join(
                    f"{issue['loc'][0]}: {issue['msg']}" for issue in error.errors()
                )
                row_errors.append(f"Row {row_number} ({details})")

    if invalid_row_count:
        detail = (
            f"{invalid_row_count} CSV row(s) have invalid feature values. "
            + "; ".join(row_errors)
        )
        if invalid_row_count > len(row_errors):
            detail += "; additional invalid rows omitted"
        raise HTTPException(status_code=422, detail=detail)

    return data, payloads


@asynccontextmanager
async def lifespan(application: FastAPI):
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            f"Model not found at {MODEL_PATH}. Place your trained model there."
        )
    if not DATA_PATH.is_file():
        raise FileNotFoundError(f"Airfoil dataset not found at {DATA_PATH}.")

    model = joblib.load(MODEL_PATH)
    if not callable(getattr(model, "predict", None)):
        raise TypeError(f"The model at {MODEL_PATH} does not implement predict().")

    data = pd.read_csv(DATA_PATH)
    required_columns = FEATURE_COLUMNS + [TARGET_COLUMN]
    missing_columns = [column for column in required_columns if column not in data]
    if missing_columns:
        raise ValueError(f"Dataset is missing required columns: {missing_columns}")

    initialize_history_store()
    application.state.model = model
    application.state.dataset = data
    yield


app = FastAPI(
    title="AeroNoise AI API",
    description="Airfoil self-noise regression and dataset exploration.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        *[
            origin.strip().rstrip("/")
            for origin in os.environ.get("FRONTEND_ORIGINS", "").split(",")
            if origin.strip()
        ],
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "X-Prediction-Count"],
)


@app.get("/")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "AeroNoise AI"}


@app.post("/predict")
def predict(
    payload: PredictionInput,
    request: Request,
    save_history: bool = False,
) -> dict[str, Any]:
    values = [getattr(payload, feature) for feature in API_FEATURES]
    prediction = float(request.app.state.model.predict(np.asarray([values], dtype=float))[0])
    if not math.isfinite(prediction):
        raise HTTPException(status_code=500, detail="The model returned a non-finite prediction.")
    result: dict[str, Any] = {"predicted_spl": prediction}
    if save_history:
        result["history_id"] = save_prediction(payload, prediction)
    return result


@app.get("/history")
def prediction_history() -> dict[str, Any]:
    return read_prediction_history()


@app.post("/predict/batch")
def predict_batch(request: Request, file: UploadFile = File(...)) -> Response:
    data, payloads = read_batch_input(file)
    values = np.asarray(
        [
            [getattr(payload, feature) for feature in API_FEATURES]
            for payload in payloads
        ],
        dtype=float,
    )
    predictions = np.asarray(request.app.state.model.predict(values), dtype=float)
    if (
        predictions.ndim != 1
        or len(predictions) != len(payloads)
        or not np.isfinite(predictions).all()
    ):
        raise HTTPException(
            status_code=500,
            detail="The model returned invalid batch predictions.",
        )

    save_batch_predictions(payloads, predictions)
    result = data.copy()
    result["predicted_spl"] = predictions
    return Response(
        content=result.to_csv(index=False),
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="airfoil_predictions.csv"',
            "X-Prediction-Count": str(len(predictions)),
        },
    )


@app.get("/metrics")
def metrics() -> dict[str, Any]:
    return load_json(METRICS_PATH)


@app.get("/feature-importance")
def feature_importance() -> dict[str, Any]:
    return load_json(IMPORTANCE_PATH)


@app.get("/dataset")
def dataset(request: Request) -> dict[str, Any]:
    data: pd.DataFrame = request.app.state.dataset
    feature_keys = [DATASET_KEYS[column] for column in FEATURE_COLUMNS]
    columns = FEATURE_COLUMNS + [TARGET_COLUMN]
    summary = {
        DATASET_KEYS[column]: {
            "label": FEATURE_LABELS[DATASET_KEYS[column]][0],
            "unit": FEATURE_LABELS[DATASET_KEYS[column]][1],
            "min": float(data[column].min()),
            "max": float(data[column].max()),
            "mean": float(data[column].mean()),
        }
        for column in columns
    }
    correlation = data[columns].corr().rename(index=DATASET_KEYS, columns=DATASET_KEYS)
    records = [
        {
            DATASET_KEYS[column]: float(row[column])
            for column in columns
        }
        for _, row in data.iterrows()
    ]
    return {
        "observations": int(len(data)),
        "features": feature_keys,
        "target": "scaled_sound_pressure",
        "summary": summary,
        "correlation": {
            row: {column: float(value) for column, value in values.items()}
            for row, values in correlation.iterrows()
        },
        "records": records,
    }


@app.get("/actual-vs-predicted")
def actual_vs_predicted(request: Request) -> dict[str, Any]:
    data: pd.DataFrame = request.app.state.dataset
    features = data[FEATURE_COLUMNS]
    target = data[TARGET_COLUMN]
    _, x_test, _, y_test = train_test_split(
        features, target, test_size=0.2, random_state=42
    )
    predictions = request.app.state.model.predict(x_test.to_numpy())
    records = [
        {"actual": float(actual), "predicted": float(predicted)}
        for actual, predicted in zip(y_test.iloc[:180], predictions[:180])
    ]
    return {"model": MODEL_PATH.name, "records": records}
