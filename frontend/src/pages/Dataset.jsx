import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, Bar, BarChart,
} from "recharts";
import { getDataset } from "../api.js";
import { FEATURES, histogram } from "../data.js";
import { ChartCard, FeatureSelect, MetricCard, SectionHeading } from "../components/Widgets.jsx";

const DATASET_FEATURES = [...FEATURES, { key: "scaled_sound_pressure", label: "Scaled sound pressure", unit: "dB", shortLabel: "Sound pressure" }];
const FEATURE_COLORS = ["#54758c", "#7891a2", "#80988c", "#a58e6d", "#8a8199", "#a87570"];

function Heatmap({ data }) {
  const features = [...data.features, data.target];
  return (
    <div className="heatmap-wrap">
      <div className="heatmap">
        <div />
        {features.map((key) => <span className="heatmap-label column-label" key={key}>{DATASET_FEATURES.find((feature) => feature.key === key)?.shortLabel}</span>)}
        {features.map((row) => (
          <div className="heatmap-row" key={row}>
            <span className="heatmap-label">{DATASET_FEATURES.find((feature) => feature.key === row)?.shortLabel}</span>
            {features.map((column) => {
              const value = data.correlation[row][column];
              return <span key={column} className="heat-cell" title={`${row} / ${column}: ${value.toFixed(2)}`} style={{ backgroundColor: `rgba(${value < 0 ? "184, 126, 118" : "113, 145, 124"}, ${0.1 + Math.abs(value) * 0.28})` }}>{value.toFixed(2)}</span>;
            })}
          </div>
        ))}
      </div>
      <div className="heatmap-legend"><span>−1</span><i /><span>0</span><i /><span>+1</span></div>
    </div>
  );
}

export default function Dataset() {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState("frequency");
  const [error, setError] = useState("");

  useEffect(() => {
    getDataset().then(setData).catch((requestError) => setError(requestError.message));
  }, []);

  const distribution = useMemo(() => data ? histogram(data.records, selected) : [], [data, selected]);
  const scatter = useMemo(
    () => data?.records.map((record) => ({ x: record[selected], y: record[data.target] })) ?? [],
    [data, selected],
  );
  const feature = DATASET_FEATURES.find((item) => item.key === selected);

  return (
    <div className="page-container">
      <SectionHeading eyebrow="DATA EXPLORER / 03" title="Explore the measurements.">
        Inspect distributions, pairwise correlations and the relationship between each measured feature and sound pressure.
      </SectionHeading>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {data && <div className="dataset-stats">
        <MetricCard label="OBSERVATIONS" value={data.observations.toLocaleString()} note="UCI wind-tunnel records" />
        <MetricCard label="INPUT FEATURES" value={String(data.features.length).padStart(2, "0")} note="measured conditions" />
        <MetricCard label="TARGET" value="SPL" note="scaled sound pressure · dB" />
      </div>}
      {data && <div className="chart-grid">
        <ChartCard title="Feature distribution" description="Histogram of observed values">
          <FeatureSelect value={selected} onChange={setSelected} />
          <div className="chart-frame chart-frame-short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} margin={{ top: 18, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="#e6eaed" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: "#596a75", fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis tick={{ fill: "#596a75", fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #dfe4e7", borderRadius: 5, color: "#293943" }} />
                <Bar dataKey="count" fill="#66859a" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="Correlation heatmap" description="Pearson correlation across the five inputs and target">
          <Heatmap data={data} />
        </ChartCard>
        <ChartCard className="full-chart" title={`${feature?.label} vs. sound pressure`} description="Each dot represents an observation in the dataset">
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 16, right: 22, bottom: 18, left: 8 }}>
                <CartesianGrid stroke="#e6eaed" />
                <XAxis type="number" dataKey="x" name={feature?.label} tick={{ fill: "#596a75", fontSize: 10 }} domain={["auto", "auto"]} tickFormatter={(value) => Number(value).toPrecision(2)} />
                <YAxis type="number" dataKey="y" name="Sound pressure" unit=" dB" tick={{ fill: "#596a75", fontSize: 10 }} domain={["auto", "auto"]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: "#fff", border: "1px solid #dfe4e7", borderRadius: 5, color: "#293943" }} />
                <Scatter data={scatter} fill={FEATURE_COLORS[DATASET_FEATURES.findIndex((item) => item.key === selected)]} fillOpacity={0.55} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>}
      {!data && !error && <div className="page-loader"><span className="loader-orbit" />Loading dataset…</div>}
    </div>
  );
}
