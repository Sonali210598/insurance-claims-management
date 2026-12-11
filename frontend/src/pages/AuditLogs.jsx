
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Management.css";

const entityTypes = [
  "CLAIM",
  "DOCUMENT",
  "PRODUCT",
  "FORM",
  "WORKFLOW",
  "USER",
];

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/audit-logs", {
        params: {
          search: search || undefined,
          action: action || undefined,
          entityType: entityType || undefined,
          page,
          limit: 15,
        },
      });

      const data = response.data.data;
      setLogs(Array.isArray(data) ? data : data?.logs || []);
      setPagination(response.data.pagination || {});
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [search, action, entityType, page]);

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Audit Logs</h1>
          <p>Track important activities and changes across the platform.</p>
        </div>
        <button className="mg-secondary" onClick={fetchLogs}>
          Refresh Logs
        </button>
      </div>

      {error && <div className="mg-error">{error}</div>}

      <div className="mg-toolbar audit-toolbar">
        <input
          placeholder="Search activity..."
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <select
          value={entityType}
          onChange={e => {
            setEntityType(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Entities</option>
          {entityTypes.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>

        <input
          placeholder="Filter by action..."
          value={action}
          onChange={e => {
            setAction(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="mg-card">
        {loading ? (
          <p className="mg-empty">Loading audit logs...</p>
        ) : (
          <div className="mg-table-wrap">
            <table className="mg-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Description</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log._id}>
                    <td>
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString()
                        : "—"}
                    </td>
                    <td>
                      {log.userId?.name || "System"}
                      <small>{log.userId?.email || ""}</small>
                    </td>
                    <td>
                      <span className="mg-status under_review">
                        {log.action}
                      </span>
                    </td>
                    <td>{log.entityType || "—"}</td>
                    <td>{log.description || "—"}</td>
                    <td>
                      <button onClick={() => setSelectedLog(log)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {!logs.length && (
                  <tr>
                    <td colSpan="6" className="mg-empty">
                      No audit records found.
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
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </button>
          <span>
            Page {pagination.page || page} of {pagination.totalPages || 1}
          </span>
          <button
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {selectedLog && (
        <div className="mg-overlay">
          <div className="mg-modal">
            <div className="mg-modal-heading">
              <h2>Audit Log Details</h2>
              <button onClick={() => setSelectedLog(null)}>×</button>
            </div>

            <div className="audit-detail">
              <p><strong>Action:</strong> {selectedLog.action}</p>
              <p><strong>Entity:</strong> {selectedLog.entityType}</p>
              <p><strong>Entity ID:</strong> {selectedLog.entityId || "—"}</p>
              <p><strong>User:</strong> {selectedLog.userId?.name || "System"}</p>
              <p><strong>Description:</strong> {selectedLog.description || "—"}</p>
              <p><strong>IP Address:</strong> {selectedLog.ipAddress || "—"}</p>

              <h3>Old Value</h3>
              <pre className="mg-json">
                {JSON.stringify(selectedLog.oldValue ?? {}, null, 2)}
              </pre>

              <h3>New Value</h3>
              <pre className="mg-json">
                {JSON.stringify(selectedLog.newValue ?? {}, null, 2)}
              </pre>
            </div>

            <div className="mg-modal-actions">
              <button className="mg-secondary" onClick={() => setSelectedLog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
