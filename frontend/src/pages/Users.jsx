
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

const roles = [
  "SUPER_ADMIN",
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
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadOrganizations = async () => {
    try {
      const response = await API.get("/organizations", {
        params: { limit: 100 },
      });
      const data = response.data.data;
      setOrganizations(Array.isArray(data) ? data : data?.organizations || []);
    } catch (err) {
      console.error("Unable to load organizations", err);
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
          page,
          limit: 10,
        },
      });

      const data = response.data.data;
      setUsers(Array.isArray(data) ? data : data?.users || []);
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
  }, [search, role, page]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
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
      organizationId: user.organizationId?._id || user.organizationId || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        role: form.role,
        organizationId: form.role === "SUPER_ADMIN" ? null : form.organizationId,
      };

      if (!editingId && form.password) {
        payload.password = form.password;
      }

      if (editingId) {
        await API.put(`/users/${editingId}`, payload);
      } else {
        await API.post("/users", payload);
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save user");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = !user.isActive;

    if (!window.confirm(
      `Are you sure you want to ${newStatus ? "activate" : "deactivate"} ${user.name}?`
    )) return;

    try {
      await API.patch(`/users/${user._id}/status`, {
        isActive: newStatus,
      });
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update user status");
    }
  };

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>User Management</h1>
          <p>Manage platform users, roles and organization access.</p>
        </div>
        <button className="mg-primary" onClick={openCreate}>+ Add User</button>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-toolbar">
        <input
          placeholder="Search name or email..."
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          value={role}
          onChange={e => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          {roles.map(item => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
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
                {users.map(user => (
                  <tr key={user._id}>
                    <td>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </td>
                    <td>{user.organizationId?.name || "Platform"}</td>
                    <td>{user.role?.replaceAll("_", " ")}</td>
                    <td>{user.phone || "—"}</td>
                    <td>
                      <span className={`mg-status ${user.isActive ? "active" : "inactive"}`}>
                        {user.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="mg-actions">
                        <button onClick={() => openEdit(user)}>Edit</button>
                        <button onClick={() => toggleStatus(user)}>
                          {user.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!users.length && (
                  <tr><td colSpan="6" className="mg-empty">No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mg-pagination">
          <button
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </button>
          <span>Page {pagination.page || page} of {pagination.totalPages || 1}</span>
          <button
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage(p => p + 1)}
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
              <button type="button" onClick={() => setShowModal(false)}>×</button>
            </div>

            <label>Full Name *</label>
            <input
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />

            <label>Email *</label>
            <input
              type="email"
              required
              disabled={Boolean(editingId)}
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />

            {!editingId && <>
              <label>Password *</label>
              <input
                type="password"
                required
                minLength="6"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
              />
            </>}

            <label>Phone</label>
            <input
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
            />

            <label>Role *</label>
            <select
              required
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value })}
            >
              {roles.map(item => (
                <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
              ))}
            </select>

            {form.role !== "SUPER_ADMIN" && (
              <>
                <label>Organization *</label>
                <select
                  required
                  value={form.organizationId}
                  onChange={e => setForm({ ...form, organizationId: e.target.value })}
                >
                  <option value="">Select organization</option>
                  {organizations.map(org => (
                    <option key={org._id} value={org._id}>{org.name}</option>
                  ))}
                </select>
              </>
            )}

            <div className="mg-modal-actions">
              <button type="button" className="mg-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="mg-primary" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update User" : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
