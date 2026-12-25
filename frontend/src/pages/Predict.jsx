import { lazy, Suspense, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createDefaultInputs } from "../data.js";
import { predict, predictDataset } from "../api.js";
import { InputControls, ResultGauge, SectionHeading } from "../components/Widgets.jsx";

const Airfoil3D = lazy(() => import("../components/Airfoil3D.jsx"));

export default function Predict() {
  const [values, setValues] = useState(createDefaultInputs);
  const [result, setResult] = useState(null);
  const [historyId, setHistoryId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [batchFile, setBatchFile] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [batchDownloadUrl, setBatchDownloadUrl] = useState("");
  const [batchError, setBatchError] = useState("");
  const [batchLoading, setBatchLoading] = useState(false);

  useEffect(() => {
    if (!batchResult) {
      setBatchDownloadUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(batchResult.blob);
    setBatchDownloadUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [batchResult]);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    setHistoryId(null);
    try {
      const response = await predict(values, { saveHistory: true });
      setResult(response.predicted_spl);
      setHistoryId(response.history_id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleBatchSubmit(event) {
    event.preventDefault();
    if (!batchFile) return;

    setBatchLoading(true);
    setBatchError("");
    setBatchResult(null);
    try {
      setBatchResult(await predictDataset(batchFile));
    } catch (requestError) {
      setBatchError(requestError.message);
    } finally {
      setBatchLoading(false);
    }
  }

  function handleBatchFileChange(event) {
    setBatchFile(event.target.files?.[0] ?? null);
    setBatchResult(null);
    setBatchError("");
  }

  return (
    <div className="page-container">
      <SectionHeading eyebrow="REGRESSION WORKSPACE / 01" title="Predict airfoil noise.">
        Tune five measured flow conditions and estimate the scaled sound-pressure level from the trained model.
      </SectionHeading>
      <div className="predict-layout">
        <motion.form className="glass-card form-card" onSubmit={handleSubmit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="card-topline"><div><p className="eyebrow">INPUT PARAMETERS</p><h2>Configure the flow</h2></div><span className="small-badge">5 FEATURES</span></div>
          <InputControls values={values} setValues={setValues} />
          <button className="button-primary submit-button" type="submit" disabled={loading}>
            {loading ? "Predicting…" : "Predict noise level"} <span>{loading ? "◌" : "↗"}</span>
          </button>
          <p className="input-footnote">Predictions are model estimates from historical wind-tunnel data.</p>
        </motion.form>
        <div className="predict-side">
          <Suspense fallback={<div className="scene-loader glass-card">Loading 3D preview…</div>}>
            <Airfoil3D
              className="predict-scene glass-card"
              interactive
              angle={values.attack_angle}
              chord={values.chord_length}
            />
          </Suspense>
          <ResultGauge value={result} />
          {historyId && <p className="history-save-note">Saved to history · <Link to="/history">View recent predictions</Link></p>}
          {error && <div className="error-banner" role="alert">{error}</div>}
        </div>
      </div>
      <section className="batch-predictor glass-card">
        <div className="card-topline batch-heading">
          <div>
            <p className="eyebrow">BATCH PREDICTION</p>
            <h2>Predict a full dataset</h2>
            <p className="batch-description">Upload a CSV to run the model on every row. The result file keeps your original columns and adds the predicted sound-pressure level.</p>
          </div>
          <span className="small-badge">CSV</span>
        </div>
        <form className="batch-form" onSubmit={handleBatchSubmit}>
          <label className="batch-file">
            <span>Choose a dataset file</span>
            <input type="file" accept=".csv,text/csv" onChange={handleBatchFileChange} />
          </label>
          <button className="button-primary" type="submit" disabled={!batchFile || batchLoading}>
            {batchLoading ? "Predicting dataset…" : "Upload and predict"} <span>{batchLoading ? "◌" : "↗"}</span>
          </button>
        </form>
        <p className="input-footnote">Required columns: frequency, attack angle, chord length, free-stream velocity and displacement thickness. UCI dataset headers are supported.</p>
        {batchError && <div className="error-banner" role="alert">{batchError}</div>}
        {batchResult && (
          <div className="batch-result" role="status">
            <p><strong>{batchResult.count.toLocaleString()} rows predicted.</strong> Results are also saved to your history.</p>
            <a className="button-secondary" href={batchDownloadUrl} download="airfoil_predictions.csv">Download predictions CSV <span>↓</span></a>
          </div>
        )}
      </section>
    </div>
  );
}
