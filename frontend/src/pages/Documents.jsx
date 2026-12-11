
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

export default function Documents() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [claims, setClaims] = useState([]);
  const [selectedClaim, setSelectedClaim] = useState("");
  const [documents, setDocuments] = useState([]);
  const [files, setFiles] = useState([]);
  const [documentType, setDocumentType] = useState("OTHER");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadClaims = async () => {
    try {
      const response = await API.get("/claims", {
        params: { limit: 100 },
      });
      const data = response.data.data;
      setClaims(Array.isArray(data) ? data : data?.claims || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load claims");
    }
  };

  const loadDocuments = async (claimId) => {
    if (!claimId) {
      setDocuments([]);
      return;
    }

    try {
      setLoading(true);
      const response = await API.get(`/documents/${claimId}`);
      const data = response.data.data;
      setDocuments(Array.isArray(data) ? data : data?.documents || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load documents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaims();
  }, []);

  useEffect(() => {
    loadDocuments(selectedClaim);
  }, [selectedClaim]);

  const uploadFiles = async (e) => {
    e.preventDefault();

    if (!files.length || !selectedClaim) {
      setError("Select a claim and at least one file.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const formData = new FormData();
      Array.from(files).forEach(file => formData.append("documents", file));
      formData.append("documentType", documentType);

      await API.post(`/documents/${selectedClaim}/upload`, formData);

      setFiles([]);
      e.target.reset();
      await loadDocuments(selectedClaim);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to upload documents");
    } finally {
      setLoading(false);
    }
  };

 
const reviewDocument = async (id, verificationStatus) => {
  const reviewerComment = window.prompt(
    verificationStatus === "REJECTED"
      ? "Enter rejection reason:"
      : "Optional review comment:"
  );

  if (verificationStatus === "REJECTED" && !reviewerComment?.trim()) {
    return;
  }

  try {
    setLoading(true);
    setError("");

    await API.patch(`/documents/${id}/review`, {
      action: verificationStatus === "VERIFIED" ? "VERIFY" : "REJECT",
      comment: reviewerComment || "",
    });

    await loadDocuments(selectedClaim);
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to review document"
    );
  } finally {
    setLoading(false);
  }
};


  const downloadDocument = async (id) => {
    try {
      const response = await API.get(`/documents/${id}/download`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `document-${id}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to download document");
    }
  };

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Document Management</h1>
          <p>Upload and verify claim supporting documents.</p>
        </div>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-card mg-document-upload">
        <h3>Claim Documents</h3>
        <label>Select Claim</label>
        <select value={selectedClaim} onChange={e => setSelectedClaim(e.target.value)}>
          <option value="">Choose a claim</option>
          {claims.map(claim => (
            <option key={claim._id} value={claim._id}>
              {claim.claimNumber} — {claim.status}
            </option>
          ))}
        </select>

        {user.role !== "SUPER_ADMIN" && (
        <form onSubmit={uploadFiles}>
          <label>Document Type</label>
          <select value={documentType} onChange={e => setDocumentType(e.target.value)}>
            <option value="OTHER">Other</option>
            <option value="ID_PROOF">ID Proof</option>
            <option value="ADDRESS_PROOF">Address Proof</option>
            <option value="INVOICE">Invoice</option>
            <option value="PHOTO">Photo</option>
            <option value="MEDICAL_REPORT">Medical Report</option>
          </select>

          <label>Choose Files</label>
          <input type="file" multiple onChange={e => setFiles(e.target.files)} />

          <button className="mg-primary" disabled={loading || !selectedClaim || !files.length}>
            {loading ? "Please wait..." : "Upload Documents"}
          </button>
        </form>
        )}
      </div>

      <div className="mg-card">
        <h3>Uploaded Documents</h3>
        {!selectedClaim ? (
          <p className="mg-empty">Select a claim to view its documents.</p>
        ) : loading ? (
          <p className="mg-empty">Loading documents...</p>
        ) : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr><th>File Name</th><th>Type</th><th>Size</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {documents.map(doc => (
                  <tr key={doc._id}>
                    <td>{doc.originalName}</td>
                    <td>{doc.documentType}</td>
                    <td>{(doc.fileSize / 1024).toFixed(1)} KB</td>
                    <td><span className={`mg-status ${doc.verificationStatus?.toLowerCase()}`}>{doc.verificationStatus}</span></td>
                    <td>
                      <div className="mg-actions">
                        <button onClick={() => downloadDocument(doc._id)}>Download</button>
                        {doc.verificationStatus === "PENDING" && <>
                          <button onClick={() => reviewDocument(doc._id, "VERIFIED")}>Verify</button>
                          <button onClick={() => reviewDocument(doc._id, "REJECTED")}>Reject</button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
                {!documents.length && <tr><td colSpan="5" className="mg-empty">No documents uploaded for this claim.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
