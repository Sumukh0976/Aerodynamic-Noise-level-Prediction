import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer.jsx";
import Navbar from "./components/Navbar.jsx";

const Home = lazy(() => import("./pages/Home.jsx"));
const Predict = lazy(() => import("./pages/Predict.jsx"));
const Visualizer = lazy(() => import("./pages/Visualizer.jsx"));
const Dataset = lazy(() => import("./pages/Dataset.jsx"));
const Models = lazy(() => import("./pages/Models.jsx"));
const Insights = lazy(() => import("./pages/Insights.jsx"));
const History = lazy(() => import("./pages/History.jsx"));
const About = lazy(() => import("./pages/About.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

function PageLoader() {
  return <div className="page-loader"><span className="loader-orbit" />Loading AeroNoise…</div>;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        className="route-frame"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22 }}
      >
        <Suspense fallback={<PageLoader />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/predict" element={<Predict />} />
            <Route path="/visualizer" element={<Visualizer />} />
            <Route path="/dataset" element={<Dataset />} />
            <Route path="/models" element={<Models />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/history" element={<History />} />
            <Route path="/about" element={<About />} />
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content"><AnimatedRoutes /></main>
      <Footer />
    </div>
  );
}
