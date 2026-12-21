const form = document.querySelector("#prediction-form");
const fieldList = document.querySelector("#field-list");
const predictButton = document.querySelector("#predict-button");
const resultDisplay = document.querySelector("#result-display");

function renderFields(features) {
  fieldList.replaceChildren();
  features.forEach((feature, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = `field${index === 4 ? " wide" : ""}`;

    const labelRow = document.createElement("div");
    labelRow.className = "field-label-row";

    const label = document.createElement("label");
    label.htmlFor = feature.key;
    label.textContent = feature.label;

    const unit = document.createElement("span");
    unit.className = "field-unit";
    unit.textContent = feature.unit;
    labelRow.append(label, unit);

    const inputWrap = document.createElement("div");
    inputWrap.className = "input-wrap";
    const input = document.createElement("input");
    input.id = feature.key;
    input.name = feature.key;
    input.type = "number";
    input.required = true;
    input.step = "any";
    input.min = feature.min;
    input.max = feature.max;
    input.value = feature.default;
    input.autocomplete = "off";
    input.setAttribute("aria-label", `${feature.label} in ${feature.unit}`);

    const stepper = document.createElement("span");
    stepper.className = "input-stepper";
    stepper.setAttribute("aria-hidden", "true");
    stepper.innerHTML = "<span>⌃</span><span>⌄</span>";
    inputWrap.append(input, stepper);

    const hint = document.createElement("span");
    hint.className = "range-hint";
    hint.textContent = `DATA RANGE  ${feature.min} — ${feature.max}`;
    wrapper.append(labelRow, inputWrap, hint);
    fieldList.append(wrapper);
  });
  predictButton.disabled = false;
}

function renderError(message) {
  resultDisplay.replaceChildren();
  const error = document.createElement("p");
  error.className = "error-message";
  error.textContent = message;
  resultDisplay.append(error);
}

async function loadMetadata() {
  try {
    const response = await fetch("/api/metadata");
    if (!response.ok) throw new Error("The prediction service is unavailable.");
    const metadata = await response.json();
    renderFields(metadata.features);
    document.querySelector("#model-name").textContent = metadata.model;
    document.querySelector("#observation-count").textContent = metadata.observations.toLocaleString();
    document.querySelector("#metric-r2").textContent = metadata.metrics.r2.toFixed(3);
    document.querySelector("#metric-mae").textContent = `${metadata.metrics.mae.toFixed(2)} dB`;
    document.querySelector("#metric-rmse").textContent = `${metadata.metrics.rmse.toFixed(2)} dB`;
    document.querySelector("#hero-observations").textContent = metadata.observations.toLocaleString();
    document.querySelector("#hero-r2").textContent = metadata.metrics.r2.toFixed(3);
  } catch (error) {
    fieldList.replaceChildren();
    renderError(error.message);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const values = Object.fromEntries(
    [...form.querySelectorAll("input")].map((input) => [input.name, Number(input.value)]),
  );
  predictButton.disabled = true;
  predictButton.querySelector("span").textContent = "Calculating...";

  try {
    const response = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Prediction failed. Please try again.");

    resultDisplay.innerHTML = "";
    const value = document.createElement("span");
    value.className = "result-value";
    value.textContent = result.prediction_db.toFixed(3);
    const unit = document.createElement("span");
    unit.className = "result-unit";
    unit.textContent = "dB";
    const line = document.createElement("div");
    line.append(value, unit);
    const label = document.createElement("div");
    label.className = "result-label";
    label.textContent = "PREDICTED SCALED SOUND PRESSURE";
    resultDisplay.append(line, label);
  } catch (error) {
    renderError(error.message);
  } finally {
    predictButton.disabled = false;
    predictButton.querySelector("span").textContent = "Run prediction";
  }
});

loadMetadata();
