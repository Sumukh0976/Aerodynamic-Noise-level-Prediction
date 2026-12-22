export const FEATURES = [
  {
    key: "frequency",
    label: "Frequency",
    shortLabel: "Frequency",
    unit: "Hz",
    min: 200,
    max: 20000,
    step: 1,
    defaultValue: 800,
    explanation: "Higher frequencies often correspond to shorter, sharper acoustic fluctuations.",
  },
  {
    key: "attack_angle",
    label: "Angle of attack",
    shortLabel: "Angle",
    unit: "deg",
    min: 0,
    max: 22.2,
    step: 0.1,
    defaultValue: 0,
    explanation: "Changing the angle alters the flow over the airfoil and can increase turbulent noise.",
  },
  {
    key: "chord_length",
    label: "Chord length",
    shortLabel: "Chord",
    unit: "m",
    min: 0.0254,
    max: 0.3048,
    step: 0.0001,
    defaultValue: 0.3048,
    explanation: "Chord length sets the airfoil scale and influences its aerodynamic and acoustic response.",
  },
  {
    key: "free_stream_velocity",
    label: "Free-stream velocity",
    shortLabel: "Velocity",
    unit: "m/s",
    min: 31.7,
    max: 71.3,
    step: 0.1,
    defaultValue: 71.3,
    explanation: "Faster flow can strengthen turbulent interactions that radiate sound.",
  },
  {
    key: "displacement_thickness",
    label: "Suction-side displacement thickness",
    shortLabel: "Thickness",
    unit: "m",
    min: 0.0004,
    max: 0.0584,
    step: 0.00001,
    defaultValue: 0.00266337,
    explanation: "Boundary-layer displacement thickness describes the near-surface flow profile.",
  },
];

export const createDefaultInputs = () =>
  Object.fromEntries(FEATURES.map(({ key, defaultValue }) => [key, defaultValue]));

export function formatValue(value, digits = 3) {
  return Number(value).toLocaleString(undefined, {
    maximumFractionDigits: digits,
  });
}

export function histogram(points, key, bins = 14) {
  if (!points.length) return [];
  const values = points.map((point) => Number(point[key]));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = (max - min) / bins || 1;
  const counts = Array.from({ length: bins }, (_, index) => ({
    range: `${formatValue(min + width * index, 1)}`,
    count: 0,
  }));
  values.forEach((value) => {
    const index = Math.min(bins - 1, Math.floor((value - min) / width));
    counts[index].count += 1;
  });
  return counts;
}
