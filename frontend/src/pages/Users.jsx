
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

const roles = [
  "ORGANIZATION_ADMIN",
  "CLAIMS_OFFICER",
  "REVIEWER",
  "CUSTOMER",
];

const emptyForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  role: "CUSTOMER",
  organizationId: "",
};

export default function Users() {
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";

  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [organizationFilter, setOrganizationFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadOrganizations = async () => {
    if (!isSuperAdmin) return;

    try {
      const response = await API.get("/organizations", {
        params: { limit: 100 },
      });

      const data = response.data.data;
      setOrganizations(
        Array.isArray(data) ? data : data?.organizations || []
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load organizations");
    }
  };

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/users", {
        params: {
          search: search || undefined,
          role: role || undefined,
          organizationId:
            isSuperAdmin && organizationFilter
              ? organizationFilter
              : undefined,
          page,
          limit: 10,
        },
      });

      setUsers(response.data.users || []);
      setPagination(response.data.pagination || {});
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrganizations();
  }, []);

  useEffect(() => {
    loadUsers();
  }, [search, role, organizationFilter, page]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEdit = (user) => {
    setEditingId(user._id);
    setForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      phone: user.phone || "",
      role: user.role || "CUSTOMER",
      organizationId:
        user.organizationId?._id || user.organizationId || "",
    });
    setError("");
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
      };

      if (isSuperAdmin && !editingId) {
        if (!form.organizationId) {
          throw new Error("Please select an organization.");
        }

        payload.organizationId = form.organizationId;
      }

      if (!editingId) {
        if (!form.password || form.password.length < 6) {
          throw new Error("Password must contain at least 6 characters.");
        }

        payload.password = form.password;
        await API.post("/users", payload);
      } else {
        await API.put(`/users/${editingId}`, payload);
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to save user");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user) => {
    if (String(user._id) === String(currentUser._id)) {
      setError("You cannot deactivate your own account.");
      return;
    }

    const newStatus = !user.isActive;

    if (
      !window.confirm(
        `Are you sure you want to ${
          newStatus ? "activate" : "deactivate"
        } ${user.name}?`
      )
    ) {
      return;
    }

    try {
      setError("");

      await API.patch(`/users/${user._id}/status`, {
        isActive: newStatus,
      });

      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update user status");
    }
  };

  const availableRoles = roles;

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>User Management</h1>
          <p>
            {isSuperAdmin
              ? "Manage users across all insurance organizations."
              : "Manage users in your organization."}
          </p>
        </div>

        <button className="mg-primary" onClick={openCreate}>
          + Add User
        </button>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-toolbar">
        <input
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          {availableRoles.map((item) => (
            <option key={item} value={item}>
              {item.replaceAll("_", " ")}
            </option>
          ))}
        </select>

        {isSuperAdmin && (
          <select
            value={organizationFilter}
            onChange={(e) => {
              setOrganizationFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Organizations</option>
            {organizations.map((org) => (
              <option key={org._id} value={org._id}>
                {org.name}
              </option>
            ))}
          </select>
        )}

        <span>{pagination.total ?? users.length} users</span>
      </div>

      <div className="mg-card">
        {loading ? (
          <p className="mg-empty">Loading users...</p>
        ) : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Organization</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </td>

                    <td>{user.organizationId?.name || "Platform"}</td>

                    <td>{user.role?.replaceAll("_", " ")}</td>

                    <td>{user.phone || "—"}</td>

                    <td>
                      <span
                        className={`mg-status ${
                          user.isActive ? "active" : "inactive"
                        }`}
                      >
                        {user.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>

                    <td>
                      <div className="mg-actions">
                        {user.role !== "SUPER_ADMIN" && (
                          <>
                            <button onClick={() => openEdit(user)}>
                              Edit
                            </button>

                            <button
                              onClick={() => toggleStatus(user)}
                              disabled={
                                String(user._id) === String(currentUser._id)
                              }
                            >
                              {user.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!users.length && (
                  <tr>
                    <td colSpan="6" className="mg-empty">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mg-pagination">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>

          <span>
            Page {pagination.page || page} of {pagination.totalPages || 1}
          </span>

          <button
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="mg-overlay">
          <form className="mg-modal" onSubmit={handleSubmit}>
            <div className="mg-modal-heading">
              <h2>{editingId ? "Edit User" : "Create User"}</h2>

              <button
                type="button"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <label>Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />

            <label>Email *</label>
            <input
              type="email"
              required
              disabled={Boolean(editingId)}
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />

            {!editingId && (
              <>
                <label>Password *</label>
                <input
                  type="password"
                  required
                  minLength="6"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </>
            )}

            <label>Phone</label>
            <input
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value })
              }
            />

            <label>Role *</label>
            <select
              required
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value })
              }
            >
              {availableRoles.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            {isSuperAdmin && !editingId && (
              <>
                <label>Organization *</label>
                <select
                  required
                  value={form.organizationId}
                  onChange={(e) =>
                    setForm({ ...form, organizationId: e.target.value })
                  }
                >
                  <option value="">Select organization</option>

                  {organizations.map((org) => (
                    <option key={org._id} value={org._id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </>
            )}

            <div className="mg-modal-actions">
              <button
                type="button"
                className="mg-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>

              <button className="mg-primary" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update User"
                  : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
