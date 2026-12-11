
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Products.css";

const initialForm = {
  name: "",
  type: "VEHICLE",
  description: "",
  coverageLimit: "",
  eligibilityRules: "",
  requiredDocuments: "",
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");
  
      const response = await API.get("/products", {
        params: { search, page, limit: 10 },
      });
  
      console.log("Products API Response:", response.data);
  
      const result = response.data;
  
      setProducts(result.products || []);
    } catch (err) {
      console.error("Fetch Products Error:", err);
  
      setError(
        err.response?.data?.message || "Unable to load products"
      );
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchProducts();
  }, [search, page]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      type: product.type || "VEHICLE",
      description: product.description || "",
      coverageLimit: product.coverageLimit ?? "",
      eligibilityRules: JSON.stringify(product.eligibilityRules || {}, null, 2),
      requiredDocuments: (product.requiredDocuments || []).join(", "),
    });
    setShowModal(true);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      let eligibilityRules = {};
      try {
        eligibilityRules = form.eligibilityRules.trim()
          ? JSON.parse(form.eligibilityRules)
          : {};
      } catch {
        setError("Eligibility Rules must contain valid JSON.");
        return;
      }

      const payload = {
        name: form.name,
        type: form.type,
        description: form.description,
        coverageLimit: Number(form.coverageLimit),
        eligibilityRules,
        requiredDocuments: form.requiredDocuments
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };

      if (editingId) {
        await API.put(`/products/${editingId}`, payload);
      } else {
        await API.post("/products", payload);
      }

      setShowModal(false);
      setForm(initialForm);
      setEditingId(null);
      await fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save product");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (product) => {
    const newStatus = !product.isActive;

    if (!window.confirm(`Are you sure you want to ${newStatus ? "activate" : "deactivate"} this product?`)) {
      return;
    }

    try {
      await API.patch(`/products/${product._id}/status`, {
        isActive: newStatus,
      });
      await fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update product status");
    }
  };

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <h1>Insurance Products</h1>
          <p>Manage insurance products, coverage and eligibility.</p>
        </div>
        <button className="product-primary-btn" onClick={openAddModal}>
          + Add Product
        </button>
      </div>

      {error && <div className="product-error">{error}</div>}

      <div className="products-toolbar">
        <input
          placeholder="Search products..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <span>{products.length} products displayed</span>
      </div>

      <div className="products-table-card">
        {loading ? (
          <p className="product-empty">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="product-empty">No products found.</p>
        ) : (
          <div className="product-table-scroll">
            <table className="product-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Coverage Limit</th>
                  <th>Required Documents</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <strong>{product.name}</strong>
                      <small>{product.description || "No description"}</small>
                    </td>
                    <td>{product.type}</td>
                    <td>
                      ₹{Number(product.coverageLimit || 0).toLocaleString("en-IN")}
                    </td>
                    <td>
                      {product.requiredDocuments?.length || 0} documents
                    </td>
                    <td>
                      <span className={`product-status ${product.isActive ? "enabled" : "disabled"}`}>
                        {product.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="product-actions">
                        <button onClick={() => openEditModal(product)}>Edit</button>
                        <button onClick={() => toggleStatus(product)}>
                          {product.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="product-pagination">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>Page {page}</span>
        <button
          disabled={products.length < 10}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>

      {showModal && (
        <div className="product-modal-overlay">
          <div className="product-modal">
            <div className="product-modal-header">
              <div>
                <h2>{editingId ? "Edit Product" : "Create Product"}</h2>
                <p>Configure product details and eligibility.</p>
              </div>
              <button className="product-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Product Name *</label>
              <input name="name" value={form.name} onChange={handleChange} required />

              <label>Product Type *</label>
              <select name="type" value={form.type} onChange={handleChange}>
                <option value="VEHICLE">Vehicle</option>
                <option value="PROPERTY">Property</option>
                <option value="TRAVEL">Travel</option>
              </select>

              <label>Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows="2" />

              <label>Coverage Limit (₹) *</label>
              <input
                type="number"
                min="0"
                name="coverageLimit"
                value={form.coverageLimit}
                onChange={handleChange}
                required
              />

              <label>Eligibility Rules (JSON)</label>
              <textarea
                name="eligibilityRules"
                value={form.eligibilityRules}
                onChange={handleChange}
                rows="4"
                placeholder='{"minAge": 18}'
              />

              <label>Required Documents (comma separated)</label>
              <input
                name="requiredDocuments"
                value={form.requiredDocuments}
                onChange={handleChange}
                placeholder="ID Proof, Address Proof, Invoice"
              />

              <div className="product-modal-actions">
                <button type="button" className="product-cancel" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="product-primary-btn" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Product" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
