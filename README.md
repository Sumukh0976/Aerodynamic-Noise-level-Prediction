# AeroNoise AI

A multi-page React app and FastAPI service for exploring the UCI Airfoil Self-Noise dataset and predicting scaled sound-pressure level (dB).

## Requirements

- Python 3.10 or newer
- Node.js 20.19+ or 22.12+

## Run the backend

From the project root, create and activate a virtual environment, then install the backend dependencies:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The backend loads `backend/model/airfoil_final_model.pkl` at startup. The repository includes a working Decision Tree model trained on the bundled dataset. To use your own trained model, copy your scikit-learn estimator to that exact path, serialized with `joblib.dump(model, "backend/model/airfoil_final_model.pkl")`. It must accept the five features in this order: frequency, angle of attack, chord length, free-stream velocity, and suction-side displacement thickness. Keep the scikit-learn version used to train the model aligned with the version in `requirements.txt`, then restart the backend after replacing the file.

The bundled `backend/data/metrics.json` contains illustrative comparison numbers, **not verified evaluation results**. Replace them with metrics from your own model evaluations. Feature importance values are saved separately in `backend/data/feature_importance.json`.

## Run the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Set `VITE_API_URL` in `frontend/.env` if the backend is hosted at a different URL.

## Deploy the frontend and API to Vercel

The React frontend and FastAPI backend must be deployed as separate Vercel projects from this repository:

1. Create the API project with the repository root as its **Root Directory**. Vercel uses `pyproject.toml` to load `backend.main:app`.
2. Add `FRONTEND_ORIGINS` to the API project's environment variables with the full frontend origin, for example `https://your-frontend.vercel.app`, then deploy the API. Its deployment URL is the API base URL.
3. Create the frontend project from the same repository with `frontend` as its **Root Directory**.
4. Add `VITE_API_URL` to the frontend project's environment variables using the API deployment URL (for example, `https://your-api.vercel.app`), then redeploy the frontend.

Vercel's function filesystem is temporary, so prediction history uses `/tmp` there and is not durable across function instances. Use a hosted database if history must persist in production.

## API

- `POST /predict` — JSON fields: `frequency`, `attack_angle`, `chord_length`, `free_stream_velocity`, `displacement_thickness`.
- `POST /predict?save_history=true` — optionally store a successful prediction in the local SQLite history database.
- `POST /predict/batch` — upload a CSV as multipart field `file`; the response is a CSV with a `predicted_spl` column and each row is saved to history.
- `GET /history` — total saved predictions and the 10 most recent entries. Older entries remain stored locally.
- `GET /metrics` — editable model-comparison metrics.
- `GET /feature-importance` — editable feature-importance data.
- `GET /dataset` — dataset statistics, correlations, and observations for charts.
- `GET /actual-vs-predicted` — held-out predictions from the loaded model.

The source data is the [UCI Airfoil Self-Noise dataset](https://archive.ics.uci.edu/dataset/291/airfoil+self+noise).

Prediction history is stored locally in `backend/data/prediction_history.sqlite3` and is excluded from Git. CSV batch uploads may use the bundled dataset's hyphenated feature headers or the predictor's snake-case field names; each input must satisfy the same value ranges as a single prediction.
