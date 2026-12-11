
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Notifications from "./components/Notifications";
import Forms from "./pages/Forms";
import Workflows from "./pages/Workflows";
import Claims from "./pages/Claims";
import Documents from "./pages/Documents";
import Users from "./pages/Users";
import AuditLogs from "./pages/AuditLogs";
import "./App.css";
import Organizations from "./pages/Organizations";
import Products from "./pages/Products";

const menuItems = [
  { name: "Dashboard", path: "/dashboard", icon: "📊" },
  { name: "Organizations", path: "/organizations", icon: "🏢" },
  { name: "Insurance Products", path: "/products", icon: "📦" },
  { name: "Dynamic Forms", path: "/forms", icon: "📝" },
  { name: "Workflows", path: "/workflows", icon: "🔄" },
  { name: "Claims", path: "/claims", icon: "📋" },
  { name: "Documents", path: "/documents", icon: "📁" },
  { name: "Notifications", path: "/notifications", icon: "🔔" },
  { name: "Audit Logs", path: "/audit-logs", icon: "📜" },
  { name: "Users", path: "/users", icon: "👥" },
  { name: "Create Claim", path: "/create-claim", icon: "➕" },
];

function MainLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const filteredMenuItems =
    user.role === "CUSTOMER"
      ? menuItems.filter((item) =>
          [
            "/dashboard",
            "/claims",
            "/create-claim",
            "/notifications",
          ].includes(item.path)
        )
      : menuItems.filter((item) => item.path !== "/create-claim");
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">🛡️</span>
          <div>
            <h2>Insurance</h2>
            <p>Management Platform</p>
          </div>
        </div>

        <div className="sidebar-menu">
          <p className="menu-heading">MAIN MENU</p>

          {filteredMenuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.name}</span>
            </NavLink>
          ))}
        </div>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-button">
            <span>🚪</span>
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

// Temporary page for modules whose frontend pages are not connected yet
function ModulePlaceholder() {
  return (
    <div className="module-placeholder">
      <h2>Module Page</h2>
      <p>This module's frontend page is not connected yet.</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/notifications" element={<Notifications />} />

            <Route path="/organizations" element={<Organizations />} />
            <Route path="/products" element={<Products />} />
            <Route path="/forms" element={<Forms />} />
            <Route path="/workflows" element={<Workflows />} />
            <Route path="/claims" element={<Claims />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/audit-logs" element={<AuditLogs />} />
            <Route path="/users" element={<Users />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
