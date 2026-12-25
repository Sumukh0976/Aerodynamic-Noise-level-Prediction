const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request(path) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`);
  } catch {
    throw new Error("The API is unavailable. Start the backend and try again.");
  }
  return parseResponse(response);
}

async function post(path, payload) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("The API is unavailable. Start the backend and try again.");
  }
  return parseResponse(response);
}

async function postFile(path, file) {
  const formData = new FormData();
  formData.append("file", file);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error("The API is unavailable. Start the backend and try again.");
  }

  if (!response.ok) return parseResponse(response);
  const count = Number(response.headers.get("X-Prediction-Count"));
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("The API did not return a valid prediction count.");
  }
  return { blob: await response.blob(), count };
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((issue) => issue.msg).join(", ")
      : data.detail || data.error;
    throw new Error(detail || `Request failed (${response.status}).`);
  }
  return data;
}

export const getMetrics = () => request("/metrics");
export const getDataset = () => request("/dataset");
export const getHistory = () => request("/history");
export const getFeatureImportance = () => request("/feature-importance");
export const getActualPredicted = () => request("/actual-vs-predicted");
export const predict = (values, { saveHistory = false } = {}) =>
  post(`/predict${saveHistory ? "?save_history=true" : ""}`, values);
export const predictDataset = (file) => postFile("/predict/batch", file);

export { API_URL };
