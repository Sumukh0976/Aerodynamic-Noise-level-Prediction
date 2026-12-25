import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getHistory } from "../api.js";
import { MetricCard, SectionHeading } from "../components/Widgets.jsx";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function History() {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getHistory().then(setHistory).catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <div className="page-container">
      <SectionHeading eyebrow="PREDICTION HISTORY / 07" title="Recent predictions.">
        Successful predictions from the predictor are saved locally. This page shows the 10 newest entries; older records remain in the database.
      </SectionHeading>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {history && (
        <>
          <div className="history-stats">
            <MetricCard label="SAVED RECORDS" value={history.total.toLocaleString()} note="stored in the local database" />
            <MetricCard label="SHOWN HERE" value={`${history.records.length} / 10`} note="most recent predictions" />
          </div>
          {history.records.length > 0 ? (
            <div className="table-wrap glass-card">
              <div className="card-topline history-table-heading">
                <div><p className="eyebrow">LATEST ENTRIES</p><h2>Prediction runs</h2></div>
                <Link className="history-new-link" to="/predict">New prediction ↗</Link>
              </div>
              <div className="table-scroll">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Saved</th>
                      <th>Source</th>
                      <th>Frequency (Hz)</th>
                      <th>Angle (°)</th>
                      <th>Chord (m)</th>
                      <th>Velocity (m/s)</th>
                      <th>Displacement (m)</th>
                      <th>Predicted SPL (dB)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.records.map((record) => (
                      <tr key={record.id}>
                        <td>{formatDate(record.created_at)}</td>
                        <td>{record.source === "batch" ? "Dataset upload" : "Single prediction"}</td>
                        <td>{record.frequency.toLocaleString()}</td>
                        <td>{record.attack_angle.toFixed(1)}</td>
                        <td>{record.chord_length.toFixed(4)}</td>
                        <td>{record.free_stream_velocity.toFixed(1)}</td>
                        <td>{record.displacement_thickness.toFixed(5)}</td>
                        <td><strong>{record.predicted_spl.toFixed(2)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {history.total > history.records.length && (
                <p className="table-note">Showing the 10 newest records. {history.total - history.records.length} older {history.total - history.records.length === 1 ? "record remains" : "records remain"} in the database.</p>
              )}
            </div>
          ) : (
            <div className="history-empty glass-card">
              <h2>No predictions saved yet</h2>
              <p>Submit a prediction to start building your local history.</p>
              <Link className="button-primary" to="/predict">Go to predictor <span>↗</span></Link>
            </div>
          )}
        </>
      )}
      {!history && !error && <div className="page-loader"><span className="loader-orbit" />Loading prediction history…</div>}
    </div>
  );
}
