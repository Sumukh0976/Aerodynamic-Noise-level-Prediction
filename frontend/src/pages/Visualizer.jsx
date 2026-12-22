import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createDefaultInputs } from "../data.js";
import { predict } from "../api.js";
import { InputControls, SectionHeading } from "../components/Widgets.jsx";

const Airfoil3D = lazy(() => import("../components/Airfoil3D.jsx"));

export default function Visualizer() {
  const [values, setValues] = useState(createDefaultInputs);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      setPrediction(null);
      try {
        const response = await predict(values);
        if (requestId.current === currentRequest) setPrediction(response.predicted_spl);
      } catch (requestError) {
        if (requestId.current === currentRequest) setError(requestError.message);
      } finally {
        if (requestId.current === currentRequest) setLoading(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [values]);

  const intensity = prediction == null ? 0.25 : Math.max(0.15, Math.min(1, (prediction - 103) / 38));
  return (
    <div className="page-container">
      <SectionHeading eyebrow="INTERACTIVE AERODYNAMICS / 02" title="Enter the flow field.">
        Rotate the airfoil, adjust the test conditions and watch the live model estimate respond.
      </SectionHeading>
      <div className="visualizer-layout">
        <section className="visualizer-scene glass-card">
          <Suspense fallback={<div className="scene-loader">Loading interactive scene…</div>}>
            <Airfoil3D interactive angle={values.attack_angle} chord={values.chord_length} velocity={values.free_stream_velocity} />
          </Suspense>
          <div className="scene-hud"><span>FLOW SPEED <b>{values.free_stream_velocity.toFixed(1)} m/s</b></span><span>ANGLE <b>{values.attack_angle.toFixed(1)}°</b></span><span>DRAG TO ORBIT</span></div>
          <div className="sound-wave" style={{ "--wave-intensity": intensity }} aria-hidden="true"><i /><i /><i /></div>
        </section>
        <aside className="glass-card visualizer-controls">
          <div className="card-topline"><div><p className="eyebrow">LIVE TEST CONDITIONS</p><h2>Airfoil controls</h2></div><span className="live-indicator"><span className="live-dot" /> LIVE</span></div>
          <InputControls values={values} setValues={setValues} compact />
          <div className="live-prediction"><span>{loading ? "UPDATING PREDICTION…" : "LIVE MODEL PREDICTION"}</span><strong>{prediction == null ? "—" : `${prediction.toFixed(2)} dB`}</strong></div>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <p className="input-footnote">Acoustic ring intensity is a visual cue scaled to the estimated level.</p>
        </aside>
      </div>
    </div>
  );
}
