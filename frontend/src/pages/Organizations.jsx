
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Organizations.css";

const initialForm = {
  name: "",
  slug: "",
  email: "",
  phone: "",
  address: "",
};

export default function Organizations() {
  const [organizations, setOrganizations] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [stats, setStats] = useState(null);
  const [showStats, setShowStats] = useState(false);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/organizations", {
        params: {
          search,
          page,
          limit: 10,
        },
      });

      setOrganizations(response.data.data || []);
      setPagination(response.data.pagination || {});
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load organizations"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, [search, page]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "name" && !editingId
        ? {
            slug: value
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          }
        : {}),
    }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowModal(true);
  };

  const openEditModal = (organization) => {
    setEditingId(organization._id);
    setForm({
      name: organization.name || "",
      slug: organization.slug || "",
      email: organization.email || "",
      phone: organization.phone || "",
      address: organization.address || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await API.put(`/organizations/${editingId}`, form);
      } else {
        await API.post("/organizations", form);
      }

      setShowModal(false);
      setForm(initialForm);
      setEditingId(null);
      await fetchOrganizations();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save organization"
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (organization) => {
    const newStatus =
      organization.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus.toLowerCase()} this organization?`
    );

    if (!confirmed) return;

    try {
      await API.patch(`/organizations/${organization._id}/status`, {
        status: newStatus,
      });

      await fetchOrganizations();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update organization status"
      );
    }
  };

  const viewStats = async (id) => {
    try {
      setError("");
      const response = await API.get(`/organizations/${id}/stats`);
      setStats(response.data.data);
      setShowStats(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load organization statistics"
      );
    }
  };

  return (
    <div className="organizations-page">
      <div className="organizations-header">
        <div>
          <h1>Organizations</h1>
          <p>Manage insurance companies registered on the platform.</p>
        </div>

        <button className="primary-btn" onClick={openAddModal}>
          + Add Organization
        </button>
      </div>

      {error && <div className="org-error">{error}</div>}

      <div className="org-toolbar">
        <input
          type="text"
          placeholder="Search by name, slug or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <span>
          Total Organizations: <strong>{pagination.total ?? 0}</strong>
        </span>
      </div>

      <div className="org-table-card">
        {loading ? (
          <div className="org-message">Loading organizations...</div>
        ) : organizations.length === 0 ? (
          <div className="org-message">No organizations found.</div>
        ) : (
          <div className="org-table-wrapper">
            <table className="org-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {organizations.map((org) => (
                  <tr key={org._id}>
                    <td>
                      <strong>{org.name}</strong>
                      <small>{org.slug}</small>
                    </td>
                    <td>{org.email}</td>
                    <td>{org.phone || "-"}</td>
                    <td>{org.address || "-"}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          org.status === "ACTIVE" ? "active" : "inactive"
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td>
                      <div className="org-actions">
                        <button
                          className="action-btn view-btn"
                          onClick={() => viewStats(org._id)}
                        >
                          Stats
                        </button>

                        <button
                          className="action-btn edit-btn"
                          onClick={() => openEditModal(org)}
                        >
                          Edit
                        </button>

                        <button
                          className="action-btn status-btn"
                          onClick={() => toggleStatus(org)}
                        >
                          {org.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="org-pagination">
          <button
            disabled={page <= 1}
            onClick={() => setPage((prev) => prev - 1)}
          >
            Previous
          </button>

          <span>
            Page {pagination.page || page} of {pagination.totalPages || 1}
          </span>

          <button
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage((prev) => prev + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="org-modal-overlay">
          <div className="org-modal">
            <div className="org-modal-header">
              <div>
                <h2>{editingId ? "Edit Organization" : "Add Organization"}</h2>
                <p>Enter the organization details below.</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Organization Name *</label>
              <input
                name="name"
                value={form.name}
                onChange={handleInputChange}
                placeholder="Enter organization name"
                required
              />

              <label>Slug *</label>
              <input
                name="slug"
                value={form.slug}
                onChange={handleInputChange}
                placeholder="organization-slug"
                required
              />

              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleInputChange}
                placeholder="contact@example.com"
                required
              />

              <label>Phone</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleInputChange}
                placeholder="Enter phone number"
              />

              <label>Address</label>
              <textarea
                name="address"
                value={form.address}
                onChange={handleInputChange}
                placeholder="Enter address"
                rows="3"
              />

              <div className="org-modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Organization"
                    : "Create Organization"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStats && stats && (
        <div className="org-modal-overlay">
          <div className="org-modal stats-modal">
            <div className="org-modal-header">
              <div>
                <h2>Organization Statistics</h2>
                <p>{stats.name}</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setShowStats(false)}
              >
                ×
              </button>
            </div>

            <div className="org-stats-grid">
              <div className="org-stat-card">
                <span>Users</span>
                <strong>{stats.users ?? 0}</strong>
              </div>

              <div className="org-stat-card">
                <span>Products</span>
                <strong>{stats.products ?? 0}</strong>
              </div>

              <div className="org-stat-card">
                <span>Claims</span>
                <strong>{stats.claims ?? 0}</strong>
              </div>
            </div>

            <p className="stats-status">
              Status: <strong>{stats.status}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
