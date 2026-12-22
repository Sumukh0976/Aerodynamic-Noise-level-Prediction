import { motion } from "framer-motion";
import { FEATURES, formatValue } from "../data.js";

export function SectionHeading({ eyebrow, title, children, action }) {
  return (
    <div className="section-heading">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p className="section-copy">{children}</p>}</div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function SliderInput({ feature, value, onChange, compact = false }) {
  return (
    <label className={`slider-field${compact ? " compact" : ""}`}>
      <span className="slider-top">
        <span>{feature.label}<small>{feature.unit}</small></span>
        <input
          className="number-input"
          aria-label={`${feature.label} value`}
          type="number"
          min={feature.min}
          max={feature.max}
          step={feature.step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </span>
      <input
        aria-label={feature.label}
        className="range-input"
        type="range"
        min={feature.min}
        max={feature.max}
        step={feature.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="range-limits"><span>{formatValue(feature.min, 4)}</span><span>{formatValue(feature.max, 4)}</span></span>
    </label>
  );
}

export function InputControls({ values, setValues, compact = false }) {
  return (
    <div className="controls-stack">
      {FEATURES.map((feature) => (
        <SliderInput
          key={feature.key}
          feature={feature}
          value={values[feature.key]}
          compact={compact}
          onChange={(value) => setValues((previous) => ({ ...previous, [feature.key]: value }))}
        />
      ))}
    </div>
  );
}

export function MetricCard({ label, value, note }) {
  return <motion.article className="metric-card glass-card" whileHover={{ y: -3 }}><span>{label}</span><strong>{value}</strong><small>{note}</small></motion.article>;
}

export function ChartCard({ title, description, children, className = "" }) {
  return <section className={`chart-card glass-card ${className}`}><div className="chart-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div></div>{children}</section>;
}

export function ResultGauge({ value }) {
  const level = value < 116 ? "quiet" : value < 129 ? "moderate" : "loud";
  const position = value == null ? 0 : Math.min(100, Math.max(0, ((value - 103) / (141 - 103)) * 100));
  return (
    <div className="gauge-card glass-card" aria-live="polite">
      <p className="eyebrow">PREDICTED SCALED SOUND PRESSURE</p>
      <div className={`gauge-value ${level}`}>{value == null ? "—" : Number(value).toFixed(2)}<span>dB</span></div>
      <div className="gauge-track"><span className="gauge-marker" style={{ left: `${position}%` }} /></div>
      <div className="gauge-labels"><span>QUIET</span><span>MODERATE</span><span>LOUD</span></div>
      <p className={`gauge-status ${level}`}>{value == null ? "Submit a flow condition to see an estimate" : `${level.toUpperCase()} · model estimate`}</p>
    </div>
  );
}

export function FeatureSelect({ value, onChange }) {
  return (
    <select className="select-input" value={value} onChange={(event) => onChange(event.target.value)} aria-label="Choose feature">
      {FEATURES.map(({ key, label, unit }) => <option key={key} value={key}>{label} ({unit})</option>)}
    </select>
  );
}
