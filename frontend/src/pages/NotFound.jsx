import { Link } from "react-router-dom";

export default function NotFound() {
  return <div className="not-found"><p className="eyebrow">404 / OUT OF RANGE</p><h1>Nothing on this heading.</h1><p>The page you requested does not exist in this flight plan.</p><Link className="button-primary" to="/">Return home <span>↗</span></Link></div>;
}
