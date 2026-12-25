import { Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

// New pages
import Landing from "./pages/Landing";
import Login from "./pages/Login";

// Existing pages
import Dashboard from "./pages/Dashboard";
import Scan from "./pages/Scan";
import Inspections from "./pages/Inspections";
import Analytics from "./pages/Analytics";
import Manufacturers from "./pages/Manufacturers";
import Reports from "./pages/Reports";
import MobileScan from "./pages/MobileScan";

function App() {
  return (
    <Routes>

      {/* Public Pages */}
      <Route
        path="/"
        element={<Landing />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      {/* Dashboard */}
      <Route element={<DashboardLayout />}>

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/scan"
          element={<Scan />}
        />

        <Route
          path="/inspections"
          element={<Inspections />}
        />

        <Route
          path="/analytics"
          element={<Analytics />}
        />

        <Route
          path="/manufacturers"
          element={<Manufacturers />}
        />

        <Route
          path="/reports"
          element={<Reports />}
        />

      </Route>

      {/* Mobile Scanner */}
      <Route
        path="/mobile-scan"
        element={<MobileScan />}
      />

    </Routes>
  );
}

export default App;