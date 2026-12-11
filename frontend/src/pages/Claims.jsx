
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

export default function Claims() {
  const [claims, setClaims] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [action, setAction] = useState("");
  const [comment, setComment] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchClaims = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/claims", {
        params: { status: status || undefined, search: search || undefined },
      });

      const data = response.data.data;
      setClaims(Array.isArray(data) ? data : data?.claims || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load claims");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, [status, search]);

  const openDetails = async (claim) => {
    try {
      const response = await API.get(`/claims/${claim._id}`);
      setSelectedClaim(
        response.data.data || response.data.claim || response.data
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load claim details");
    }
  };

  const performAction = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      await API.post(`/claims/${selectedClaim._id}/action`, {
        action,
        comment,
        rejectionReason,
      });

      setSelectedClaim(null);
      setAction("");
      setComment("");
      setRejectionReason("");
      await fetchClaims();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to process claim action");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Claims Management</h1>
          <p>Review, track and process insurance claims.</p>
        </div>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-toolbar">
        <input
          placeholder="Search claim number..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="INFO_REQUESTED">Info Requested</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <div className="mg-card">
        {loading ? <p className="mg-empty">Loading claims...</p> : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr>
                  <th>Claim Number</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Requested Amount</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {claims.map(claim => (
                  <tr key={claim._id}>
                    <td><strong>{claim.claimNumber}</strong></td>
                    <td>{claim.customerId?.name || "—"}</td>
                    <td>{claim.productId?.name || "—"}</td>
                    <td>₹{Number(claim.requestedAmount || 0).toLocaleString("en-IN")}</td>
                    <td><span className={`mg-status ${claim.status?.toLowerCase()}`}>{claim.status}</span></td>
                    <td>{claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : "—"}</td>
                    <td><button onClick={() => openDetails(claim)}>View Details</button></td>
                  </tr>
                ))}
                {!claims.length && <tr><td colSpan="7" className="mg-empty">No claims found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedClaim && (
        <div className="mg-overlay">
          <div className="mg-modal">
            <div className="mg-modal-heading">
              <h2>Claim Details</h2>
              <button onClick={() => setSelectedClaim(null)}>×</button>
            </div>

            <div className="claim-details-grid">
              <div><span>Claim Number</span><strong>{selectedClaim.claimNumber}</strong></div>
              <div><span>Status</span><strong>{selectedClaim.status}</strong></div>
              <div><span>Customer</span><strong>{selectedClaim.customerId?.name || "—"}</strong></div>
              <div><span>Product</span><strong>{selectedClaim.productId?.name || "—"}</strong></div>
              <div><span>Requested Amount</span><strong>₹{Number(selectedClaim.requestedAmount || 0).toLocaleString("en-IN")}</strong></div>
              <div><span>Approved Amount</span><strong>₹{Number(selectedClaim.approvedAmount || 0).toLocaleString("en-IN")}</strong></div>
            </div>

            <h3>Claim Data</h3>
            <pre className="mg-json">{JSON.stringify(selectedClaim.claimData || {}, null, 2)}</pre>

            {["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED"].includes(selectedClaim.status) && (
              <form onSubmit={performAction}>
                <label>Action</label>
                <select required value={action} onChange={e => setAction(e.target.value)}>
                  <option value="">Select action</option>
                  <option value="APPROVE">Approve</option>
                  <option value="REJECT">Reject</option>
                  <option value="REQUEST_INFO">Request Information</option>
                  <option value="FORWARD">Forward</option>
                </select>

                {action === "REJECT" && (
                  <>
                    <label>Rejection Reason *</label>
                    <textarea required value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} />
                  </>
                )}

                <label>Comment / Instructions</label>
                <textarea value={comment} onChange={e => setComment(e.target.value)} />

                <div className="mg-modal-actions">
                  <button type="button" className="mg-secondary" onClick={() => setSelectedClaim(null)}>Close</button>
                  <button className="mg-primary" disabled={loading}>
                    {loading ? "Processing..." : "Submit Action"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
