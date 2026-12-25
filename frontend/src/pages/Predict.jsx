import { lazy, Suspense, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createDefaultInputs } from "../data.js";
import { predict } from "../api.js";
import { InputControls, ResultGauge, SectionHeading } from "../components/Widgets.jsx";

const Airfoil3D = lazy(() => import("../components/Airfoil3D.jsx"));

export default function Predict() {
  const [values, setValues] = useState(createDefaultInputs);
  const [result, setResult] = useState(null);
  const [historyId, setHistoryId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
    </div>
  );
}
