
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
import Organizations from "./pages/Organizations";
import Products from "./pages/Products";
import "./App.css";

const ROLE = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ORGANIZATION_ADMIN: "ORGANIZATION_ADMIN",
  CLAIMS_OFFICER: "CLAIMS_OFFICER",
  REVIEWER: "REVIEWER",
  CUSTOMER: "CUSTOMER",
};

const menuItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: "📊",
    roles: Object.values(ROLE),
  },
  {
    name: "Organizations",
    path: "/organizations",
    icon: "🏢",
    roles: [ROLE.SUPER_ADMIN],
  },
  {
    name: "Insurance Products",
    path: "/products",
    icon: "📦",
    roles: [ROLE.SUPER_ADMIN, ROLE.ORGANIZATION_ADMIN],
  },
  {
    name: "Dynamic Forms",
    path: "/forms",
    icon: "📝",
    roles: [ROLE.SUPER_ADMIN, ROLE.ORGANIZATION_ADMIN],
  },
  {
    name: "Workflows",
    path: "/workflows",
    icon: "🔄",
    roles: [ROLE.SUPER_ADMIN, ROLE.ORGANIZATION_ADMIN],
  },
  {
    name: "Claims",
    path: "/claims",
    icon: "📋",
    roles: Object.values(ROLE),
  },
  {
    name: "Documents",
    path: "/documents",
    icon: "📁",
    roles: Object.values(ROLE),
  },
  {
    name: "Notifications",
    path: "/notifications",
    icon: "🔔",
    roles: Object.values(ROLE),
  },
  {
    name: "Audit Logs",
    path: "/audit-logs",
    icon: "📜",
    roles: [ROLE.SUPER_ADMIN, ROLE.ORGANIZATION_ADMIN],
  },
  {
    name: "Users",
    path: "/users",
    icon: "👥",
    roles: [ROLE.SUPER_ADMIN, ROLE.ORGANIZATION_ADMIN],
  },
];

function RoleProtectedRoute({ allowedRoles }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

function MainLayout() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const filteredMenuItems = menuItems.filter((item) =>
    item.roles.includes(user.role)
  );

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            {/* All roles */}
            <Route element={
              <RoleProtectedRoute allowedRoles={Object.values(ROLE)} />
            }>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/claims" element={<Claims />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>

            {/* Super Admin only */}
            <Route element={
              <RoleProtectedRoute allowedRoles={[ROLE.SUPER_ADMIN]} />
            }>
              <Route path="/organizations" element={<Organizations />} />
            </Route>

            {/* Super Admin + Organization Admin */}
            <Route element={
              <RoleProtectedRoute
                allowedRoles={[ROLE.SUPER_ADMIN, ROLE.ORGANIZATION_ADMIN]}
              />
            }>
              <Route path="/products" element={<Products />} />
              <Route path="/forms" element={<Forms />} />
              <Route path="/workflows" element={<Workflows />} />
              <Route path="/audit-logs" element={<AuditLogs />} />
              <Route path="/users" element={<Users />} />
            </Route>
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
