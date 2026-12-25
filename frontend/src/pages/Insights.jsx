import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getFeatureImportance } from "../api.js";
import { FEATURES } from "../data.js";
import { ChartCard, SectionHeading } from "../components/Widgets.jsx";

const COLORS = ["#3d81b8", "#6e9dbd", "#80988c", "#a58e6d", "#8a8199"];

export default function Insights() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getFeatureImportance().then(setData).catch((requestError) => setError(requestError.message));
  }, []);
  return (
    <div className="page-container">
      <SectionHeading eyebrow="FEATURE INSIGHTS / 05" title="Read the flow signals.">
        Feature importance shows how much each input contributes to the loaded estimator. It does not indicate whether a feature increases or decreases noise.
      </SectionHeading>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {data && <div className="insights-layout">
        <ChartCard title="Model feature importance" description="Decision Tree impurity-based importance from the bundled model">
          <div className="importance-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.features} layout="vertical" margin={{ top: 8, right: 25, bottom: 8, left: 14 }}>
                <CartesianGrid stroke="#e6eaed" horizontal={false} />
                <XAxis type="number" domain={[0, "auto"]} tick={{ fill: "#596a75", fontSize: 10 }} />
                <YAxis type="category" dataKey="label" width={130} tick={{ fill: "#52636e", fontSize: 10 }} />
                <Tooltip formatter={(value) => Number(value).toFixed(3)} contentStyle={{ background: "#fff", border: "1px solid #dfe4e7", borderRadius: 5, color: "#293943" }} />
                <Bar dataKey="importance" name="Importance" radius={[0, 5, 5, 0]}>{data.features.map((feature, index) => <Cell key={feature.key} fill={COLORS[index % COLORS.length]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-footnote">Importance scores describe this particular tree model. They are not causal effects or signed relationships.</p>
        </ChartCard>
        <div className="insight-list">
          {data.features.map((item, index) => {
            const explanation = FEATURES.find((feature) => feature.key === item.key)?.explanation ?? "This measured feature contributes to the model's learned relationships.";
            return <article className="insight-row glass-card" key={item.key}><span className="insight-index">0{index + 1}</span><div><h2>{item.label}</h2><p>{explanation}</p><small>{item.unit} · importance {Number(item.importance).toFixed(3)}</small></div></article>;
          })}
        </div>
      </div>}
      {!data && !error && <div className="page-loader"><span className="loader-orbit" />Loading feature insights…</div>}
    </div>
  );
}
