import { Link, NavLink } from "react-router-dom";

const links = [
  ["/", "Dashboard"],
  ["/predict", "Predict"],
  ["/visualizer", "3D Lab"],
  ["/dataset", "Dataset"],
  ["/models", "Models"],
  ["/insights", "Insights"],
  ["/history", "History"],
  ["/about", "About"],
];

export default function Navbar() {
  return (
    <aside className="site-sidebar">
      <div className="nav-inner">
        <Link className="brand" to="/" aria-label="AeroNoise home">
          <span className="brand-mark"><span /><span /><span /></span>
          <span>AERO<span className="brand-accent">NOISE</span><small>AIRFOIL AEROACOUSTICS</small></span>
        </Link>
        <p className="nav-section-label">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>{label}</NavLink>
          ))}
        </nav>
        <Link className="nav-cta" to="/predict">Make a prediction <span>↗</span></Link>
      </div>
    </aside>
  );
}
