import { useEffect, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { getActualPredicted, getMetrics } from "../api.js";
import { ChartCard, MetricCard, SectionHeading } from "../components/Widgets.jsx";

const MODEL_COLORS = ["#3d81b8", "#6e9dbd", "#80988c", "#a58e6d", "#8a8199", "#a87570"];

export default function Models() {
  const [metrics, setMetrics] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([getMetrics(), getActualPredicted()])
      .then(([metricData, predictionData]) => {
        setMetrics(metricData);
        setComparison(predictionData);
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  const best = metrics?.models.reduce((current, model) => model.mae < current.mae ? model : current, metrics.models[0]);
  const chartData = metrics?.models ?? [];
  return (
    <div className="page-container">
      <SectionHeading eyebrow="MODEL EVALUATION / 04" title="Compare the regressors.">
        Review example model metrics and compare held-out predictions from the model currently loaded by the API.
      </SectionHeading>
      {metrics?.is_placeholder && <div className="notice-banner">Sample comparison metrics are illustrative placeholders. Replace <code>backend/data/metrics.json</code> with verified evaluation results.</div>}
      {error && <div className="error-banner" role="alert">{error}</div>}
      {metrics && <div className="model-summary">
        <MetricCard label="MODELS" value={String(metrics.models.length).padStart(2, "0")} note="regression approaches" />
        <MetricCard label="LOWEST SAMPLE MAE" value={best.mae.toFixed(2)} note={`${best.name} · illustrative only`} />
        <MetricCard label="ACTIVE MODEL" value="Decision Tree" note="loaded estimator on API" />
      </div>}
      {metrics && <div className="chart-grid">
        <ChartCard title="Error metrics by model" description="Lower MAE and RMSE indicate smaller average prediction error">
          <div className="chart-frame chart-frame-short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 16, right: 8, bottom: 35, left: -12 }}>
                <CartesianGrid stroke="#e6eaed" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={-18} textAnchor="end" height={65} tick={{ fill: "#596a75", fontSize: 9 }} />
                <YAxis tick={{ fill: "#596a75", fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #dfe4e7", borderRadius: 5, color: "#293943" }} />
                <Legend wrapperStyle={{ color: "#52636e", fontSize: 11 }} />
                <Bar dataKey="mae" name="MAE" fill="#367fb8" radius={[2, 2, 0, 0]} />
                <Bar dataKey="rmse" name="RMSE" fill="#92b4cb" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard title="R² score" description="Illustrative goodness-of-fit comparison (higher is better)">
          <div className="chart-frame chart-frame-short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 16, right: 14, bottom: 35, left: -12 }}>
                <CartesianGrid stroke="#e6eaed" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={-18} textAnchor="end" height={65} tick={{ fill: "#596a75", fontSize: 9 }} />
                <YAxis domain={[0, 1]} tick={{ fill: "#596a75", fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #dfe4e7", borderRadius: 5, color: "#293943" }} />
                <Bar dataKey="r2" name="R²" radius={[3, 3, 0, 0]}>{chartData.map((model, index) => <Cell key={model.name} fill={MODEL_COLORS[index % MODEL_COLORS.length]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard className="full-chart" title="Actual vs. predicted" description={`Held-out sample from ${comparison?.model ?? "the loaded model"} · points near the diagonal indicate closer estimates`}>
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 18, right: 22, bottom: 18, left: 10 }}>
                <CartesianGrid stroke="#e6eaed" />
                <XAxis type="number" dataKey="actual" name="Actual" unit=" dB" domain={[100, 145]} tick={{ fill: "#596a75", fontSize: 10 }} />
                <YAxis type="number" dataKey="predicted" name="Predicted" unit=" dB" domain={[100, 145]} tick={{ fill: "#596a75", fontSize: 10 }} />
                <ReferenceLine segment={[{ x: 100, y: 100 }, { x: 145, y: 145 }]} stroke="#9aa6ad" strokeDasharray="5 5" />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #dfe4e7", borderRadius: 5, color: "#293943" }} />
                <Scatter data={comparison?.records ?? []} fill="#66859a" fillOpacity={0.62} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>}
      {metrics && <div className="table-wrap glass-card">
        <h2>Comparison data</h2>
        <div className="table-scroll"><table><thead><tr><th>Model</th><th>MAE ↓</th><th>MSE ↓</th><th>RMSE ↓</th><th>R² ↑</th></tr></thead>
          <tbody>{chartData.map((model) => <tr className={model.name === best.name ? "best-row" : ""} key={model.name}><td>{model.name}{model.name === best.name && <span className="best-tag">LOWEST MAE*</span>}</td><td>{model.mae.toFixed(2)}</td><td>{model.mse.toFixed(2)}</td><td>{model.rmse.toFixed(2)}</td><td>{model.r2.toFixed(3)}</td></tr>)}</tbody>
        </table></div>
        <p className="table-note">* Lowest MAE among the displayed sample values; sample metrics are not verified model evaluations.</p>
      </div>}
      {!metrics && !error && <div className="page-loader"><span className="loader-orbit" />Loading model results…</div>}
    </div>
  );
}
