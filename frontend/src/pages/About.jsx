import { motion } from "framer-motion";
import { SectionHeading } from "../components/Widgets.jsx";

const steps = [
  ["01", "Exploratory analysis", "Inspect the NASA measurements, variable ranges, target distribution and pairwise relationships."],
  ["02", "Preprocessing", "Validate feature columns, units and numeric values before preparing model-ready inputs."],
  ["03", "Model training", "Fit regression estimators to aerodynamic conditions and measured scaled sound pressure."],
  ["04", "Tuning", "Compare model settings on training data while keeping evaluation data separate."],
  ["05", "Evaluation", "Report MAE, MSE, RMSE and R² on held-out records, then examine actual-versus-predicted behavior."],
];

export default function About() {
  return (
    <div className="page-container">
      <SectionHeading eyebrow="PROJECT NOTES / 06" title="From data to decibels.">
        AeroNoise AI is an educational machine-learning project for investigating airfoil self-noise using measured wind-tunnel data.
      </SectionHeading>
      <section className="about-intro glass-card">
        <div><p className="eyebrow">PROJECT OBJECTIVE</p><h2>Estimate scaled sound pressure from flow conditions.</h2></div>
        <p>The application serves a scikit-learn regression model through FastAPI and pairs it with an interactive React interface. Inputs follow the UCI dataset's five aerodynamic features; the output is a model estimate of scaled sound pressure level in decibels—not a replacement for acoustic testing.</p>
      </section>
      <section className="timeline-section">
        <div className="subsection-heading"><p className="eyebrow">METHODOLOGY</p><h2>A transparent workflow.</h2></div>
        <div className="timeline">
          {steps.map(([number, title, description], index) => (
            <motion.article className="timeline-step" key={number} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ delay: index * 0.08 }}>
              <span className="timeline-marker">{number}</span><div><h3>{title}</h3><p>{description}</p></div>
            </motion.article>
          ))}
        </div>
      </section>
      <section className="about-bottom">
        <article className="glass-card source-card"><p className="eyebrow">DATASET SOURCE</p><h2>UCI Airfoil Self-Noise</h2><p>1,503 records of aerodynamic and acoustic measurements collected from airfoil blade sections in an anechoic wind tunnel.</p><a href="https://archive.ics.uci.edu/dataset/291/airfoil+self+noise" target="_blank" rel="noreferrer">Visit the UCI repository ↗</a></article>
        <article className="glass-card stack-card"><p className="eyebrow">TECH STACK</p><div className="stack-icons">{["React 18", "Vite", "Tailwind CSS", "Framer Motion", "Three.js", "Recharts", "FastAPI", "scikit-learn"].map((tech) => <span key={tech}><i>{tech.slice(0, 1)}</i>{tech}</span>)}</div></article>
      </section>
    </div>
  );
}
