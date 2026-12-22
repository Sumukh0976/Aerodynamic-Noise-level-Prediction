import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <Link className="footer-brand" to="/">AERONOISE AI</Link>
      <span>Airfoil self-noise prediction · UCI Machine Learning Repository</span>
      <a href="https://archive.ics.uci.edu/dataset/291/airfoil+self+noise" target="_blank" rel="noreferrer">Dataset source ↗</a>
    </footer>
  );
}
