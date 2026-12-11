
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

const emptyWorkflow = {
  name: "",
  productId: "",
  description: "",
  stages: "[]",
  rules: "[]",
  slaHours: 48,
};

export default function Workflows() {
  const [workflows, setWorkflows] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyWorkflow);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const [workflowRes, productRes] = await Promise.all([
        API.get("/workflows"),
        API.get("/products"),
      ]);
      console.log(productRes.data)
      const w = workflowRes.data;
      const p = productRes.data.products;
      setWorkflows(Array.isArray(w) ? w : w?.workflows || []);
      setProducts(Array.isArray(p) ? p : p?.products || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load workflows");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyWorkflow);
    setShowModal(true);
  };

  const openEdit = async (item) => {
    try {
      const response = await API.get(`/workflows/${item._id}`);
      const data = response.data.data || response.data.workflow || response.data;
      setEditingId(item._id);
      setForm({
        name: data.name || "",
        productId: data.productId?._id || data.productId || "",
        description: data.description || "",
        stages: JSON.stringify(data.stages || [], null, 2),
        rules: JSON.stringify(data.rules || [], null, 2),
        slaHours: data.slaHours || 48,
      });
      setShowModal(true);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load workflow");
    }
  };

  const saveWorkflow = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        productId: form.productId,
        description: form.description,
        stages: JSON.parse(form.stages),
        rules: JSON.parse(form.rules),
        slaHours: Number(form.slaHours),
      };

      setLoading(true);
      if (editingId) {
        await API.put(`/workflows/${editingId}`, payload);
      } else {
        await API.post("/workflows", payload);
      }

      setShowModal(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof SyntaxError
          ? "Stages and Rules must be valid JSON."
          : err.response?.data?.message || "Unable to save workflow"
      );
    } finally {
      setLoading(false);
    }
  };

  const publishWorkflow = async (id) => {
    if (!window.confirm("Publish this workflow version?")) return;
    try {
      await API.patch(`/workflows/${id}/publish`, {});
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to publish workflow");
    }
  };

  const previewWorkflow = async (id) => {
    try {
      const response = await API.post(`/workflows/${id}/preview`, {
        claimData: { requestedAmount: 150000 },
      });
      setPreview(response.data.data || response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to preview workflow");
    }
  };

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Workflows</h1>
          <p>Configure claim review and approval stages.</p>
        </div>
        <button className="mg-primary" onClick={openCreate}>+ Create Workflow</button>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-card">
        {loading ? <p className="mg-empty">Loading workflows...</p> : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr><th>Name</th><th>Product</th><th>Version</th><th>Stages</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {workflows.map(item => (
                  <tr key={item._id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.productId?.name || products.find(p => p._id === item.productId)?.name || "—"}</td>
                    <td>v{item.version}</td>
                    <td>{item.stages?.length || 0}</td>
                    <td><span className={`mg-status ${item.status?.toLowerCase()}`}>{item.status}</span></td>
                    <td>
                      <div className="mg-actions">
                        <button onClick={() => previewWorkflow(item._id)}>Preview</button>
                        {item.status === "DRAFT" && <>
                          <button onClick={() => openEdit(item)}>Edit</button>
                          <button onClick={() => publishWorkflow(item._id)}>Publish</button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
                {!workflows.length && <tr><td colSpan="6" className="mg-empty">No workflows found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="mg-overlay">
          <form className="mg-modal" onSubmit={saveWorkflow}>
            <div className="mg-modal-heading">
              <h2>{editingId ? "Edit Workflow" : "Create Workflow"}</h2>
              <button type="button" onClick={() => setShowModal(false)}>×</button>
            </div>

            <label>Workflow Name *</label>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />

            <label>Product *</label>
            <select required value={form.productId} onChange={e => setForm({ ...form, productId: e.target.value })}>
              <option value="">Select product</option>
              {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>

            <label>Description</label>
            <textarea rows="2" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />

            <label>SLA Hours</label>
            <input type="number" min="1" value={form.slaHours} onChange={e => setForm({ ...form, slaHours: e.target.value })} />

            <label>Stages JSON *</label>
            <textarea rows="9" required value={form.stages} onChange={e => setForm({ ...form, stages: e.target.value })} />

            <label>Rules JSON</label>
            <textarea rows="4" value={form.rules} onChange={e => setForm({ ...form, rules: e.target.value })} />

            <p className="mg-hint">Each stage should follow your workflowEngine schema: stageKey, name, assignedRole, order, approvalType and conditions.</p>

            <div className="mg-modal-actions">
              <button type="button" className="mg-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="mg-primary" disabled={loading}>{loading ? "Saving..." : "Save Workflow"}</button>
            </div>
          </form>
        </div>
      )}

      {preview && (
        <div className="mg-overlay">
          <div className="mg-modal">
            <div className="mg-modal-heading">
              <h2>Workflow Preview</h2>
              <button onClick={() => setPreview(null)}>×</button>
            </div>
            <pre className="mg-json">{JSON.stringify(preview, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
