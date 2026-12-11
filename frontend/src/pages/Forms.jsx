
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

const emptyForm = {
  name: "",
  productId: "",
  fields: "[]",
  settings: "{}",
};

export default function Forms() {
  const [forms, setForms] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const [formRes, productRes] = await Promise.all([
        API.get("/forms"),
        API.get("/products"),
      ]);

      const formData = formRes.data.data;
      const productData = productRes.data.data;

      setForms(Array.isArray(formData) ? formData : formData?.forms || []);
      setProducts(
        Array.isArray(productData) ? productData : productData?.products || []
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load forms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = async (item) => {
    try {
      const response = await API.get(`/forms/${item._id}`);
      const data = response.data.data || response.data.form || response.data;

      setEditingId(item._id);
      setForm({
        name: data.name || "",
        productId: data.productId?._id || data.productId || "",
        fields: JSON.stringify(data.fields || [], null, 2),
        settings: JSON.stringify(data.settings || {}, null, 2),
      });
      setShowModal(true);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load form details");
    }
  };

  const saveForm = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        name: form.name,
        productId: form.productId,
        fields: JSON.parse(form.fields),
        settings: JSON.parse(form.settings),
      };

      setLoading(true);
      if (editingId) {
        await API.put(`/forms/${editingId}`, payload);
      } else {
        await API.post("/forms", payload);
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof SyntaxError
          ? "Fields and Settings must contain valid JSON."
          : err.response?.data?.message || "Unable to save form"
      );
    } finally {
      setLoading(false);
    }
  };

  const publishForm = async (id) => {
    if (!window.confirm("Publish this form version?")) return;

    try {
      await API.patch(`/forms/${id}/publish`, {});
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to publish form");
    }
  };

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Dynamic Forms</h1>
          <p>Create and manage product claim forms.</p>
        </div>
        <button className="mg-primary" onClick={openCreate}>+ Create Form</button>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-card">
        {loading ? <p className="mg-empty">Loading forms...</p> : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr>
                  <th>Form Name</th>
                  <th>Product</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Fields</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {forms.map((item) => (
                  <tr key={item._id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.productId?.name || products.find(p => p._id === item.productId)?.name || "—"}</td>
                    <td>v{item.version}</td>
                    <td><span className={`mg-status ${item.status?.toLowerCase()}`}>{item.status}</span></td>
                    <td>{item.fields?.length || 0}</td>
                    <td>
                      <div className="mg-actions">
                        {item.status === "DRAFT" && <>
                          <button onClick={() => openEdit(item)}>Edit</button>
                          <button onClick={() => publishForm(item._id)}>Publish</button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
                {!forms.length && <tr><td colSpan="6" className="mg-empty">No forms found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="mg-overlay">
          <form className="mg-modal" onSubmit={saveForm}>
            <div className="mg-modal-heading">
              <h2>{editingId ? "Edit Draft Form" : "Create Form"}</h2>
              <button type="button" onClick={() => setShowModal(false)}>×</button>
            </div>

            <label>Form Name *</label>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />

            <label>Insurance Product *</label>
            <select required value={form.productId} onChange={e => setForm({ ...form, productId: e.target.value })}>
              <option value="">Select product</option>
              {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>

            <label>Fields JSON *</label>
            <textarea rows="10" required value={form.fields} onChange={e => setForm({ ...form, fields: e.target.value })} />

            <label>Settings JSON</label>
            <textarea rows="4" value={form.settings} onChange={e => setForm({ ...form, settings: e.target.value })} />

            <p className="mg-hint">Use your backend form field schema. Example field: {"{"}"name":"incidentDate","label":"Incident Date","type":"date","required":true{"}"}</p>

            <div className="mg-modal-actions">
              <button type="button" className="mg-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="mg-primary" disabled={loading}>{loading ? "Saving..." : "Save Form"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
