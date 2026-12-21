# Airfoil Acoustics — Noise Predictor

A local Flask web interface for predicting scaled sound-pressure level (dB) from the NASA Airfoil Self-Noise dataset. The exported `app` object also supports Python web-app launchers. It trains a `DecisionTreeRegressor` with the notebook's 80/20 split and `random_state=42`, then serves predictions from the trained model.

## Run on Windows

From this project directory in PowerShell:

```powershell
& '.\.venv\Scripts\python.exe' -m pip install -r requirements.txt
& '.\.venv\Scripts\python.exe' app.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Stop the server with `Ctrl+C`.

The project includes `data/airfoil_self_noise.csv`, downloaded from the [UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/291/airfoil+self+noise), so the application does not need network access at runtime.
