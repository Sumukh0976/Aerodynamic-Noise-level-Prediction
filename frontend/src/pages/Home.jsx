import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { MetricCard } from "../components/Widgets.jsx";

const Airfoil3D = lazy(() => import("../components/Airfoil3D.jsx"));

export default function Home() {
  return (
    <div className="page-container">
      <section className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">AIRFOIL AEROACOUSTICS</p>
          <p className="project-title">UCI AIRFOIL SELF-NOISE DATASET · REGRESSION STUDY</p>
          <h1>Understanding<br />airfoil <span>noise.</span></h1>
          <p className="hero-description">
            Explore how airfoil geometry and flow conditions shape aerodynamic noise. Use wind-tunnel measurements, an interactive 3D view and a regression model to investigate sound pressure.
          </p>
          <div className="hero-actions">
            <Link className="button-primary" to="/predict">Try Prediction <span>↗</span></Link>
            <Link className="button-secondary" to="/visualizer">Explore 3D <span>◉</span></Link>
          </div>
          <div className="hero-note">UCI AIRFOIL SELF-NOISE · SCALED SPL (dB)</div>
        </div>
        <div className="hero-visual glass-card">
          <div className="visual-grid" />
          <Suspense fallback={<div className="scene-loader">Loading 3D airfoil…</div>}>
            <Airfoil3D className="hero-scene" />
          </Suspense>
          <div className="scene-caption"><span>LIVE FLOW MODEL</span><span>NACA STYLE / 0012</span></div>
          <div className="scene-coordinate">CHORD SECTION · 3D</div>
        </div>
      </section>
      <section className="hero-stats">
        <MetricCard label="DATASET" value="1,503" note="wind-tunnel observations" />
        <MetricCard label="INPUTS" value="05" note="aerodynamic features" />
        <MetricCard label="PREDICTION" value="dB" note="scaled sound pressure level" />
        <MetricCard label="WORKFLOW" value="ML" note="regression + evaluation" />
      </section>
      <section className="home-explore">
        <div><p className="eyebrow">FROM MEASUREMENT TO INSIGHT</p><h2>One dataset.<br /><span>Many ways to explore.</span></h2></div>
        <div className="explore-links">
          <Link to="/dataset"><span>01</span><strong>Explore the data</strong><small>Distributions, correlations and observations ↗</small></Link>
          <Link to="/models"><span>02</span><strong>Compare models</strong><small>Review regression metrics and predictions ↗</small></Link>
          <Link to="/insights"><span>03</span><strong>Understand the features</strong><small>See model importance and physical context ↗</small></Link>
        </div>
      </section>
    </div>
  );
}
