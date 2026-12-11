import { useEffect, useState } from "react";
import "./Dashboard.css";
import API from "../services/api";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from "recharts";


const getHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const formatAmount = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const StatCard = ({ title, value, subtitle }) => (
  <div className="dashboard-stat-card">
    <p>{title}</p>
    <h2>{value}</h2>
    {subtitle && <small>{subtitle}</small>}
  </div>
);

export default function Dashboard() {
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const [overview, setOverview] = useState({});
  const [trends, setTrends] = useState([]);
  const [products, setProducts] = useState([]);
  const [deadlines, setDeadlines] = useState({
    overdue: [],
    approaching: [],
  });
  const [claims, setClaims] = useState([]);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const getParams = (filters = { from, to }) => {
    const params = new URLSearchParams();

    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);

    return params.toString();
  };

  const fetchDashboard = async (filters = { from, to }) => {
    try {
      setLoading(true);
      setError("");

      const query = getParams(filters);
      const suffix = query ? `?${query}` : "";

      const [overviewRes, trendsRes, productsRes, deadlinesRes] =
        await Promise.all([
          API.get(`/dashboard/overview${suffix}`),
          API.get(`/dashboard/trends${suffix}`),
          API.get(`/dashboard/products${suffix}`),
          API.get(`/dashboard/deadlines${suffix}`),
        ]);

      setOverview(overviewRes.data.data);
      setTrends(trendsRes.data.data);
      setProducts(productsRes.data.data);
      setDeadlines(deadlinesRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const fetchClaims = async (
    currentPage = 1,
    filters = { from, to, status }
  ) => {
    try {
      const params = new URLSearchParams();

      params.set("page", currentPage);
      params.set("limit", isSuperAdmin ? 5 : 10);

      if (filters.from) params.set("from", filters.from);
      if (filters.to) params.set("to", filters.to);
      if (filters.status) params.set("status", filters.status);

      const response = await API.get(
        `/dashboard/claims?${params.toString()}`
      );

      setClaims(response.data.data);
      setPagination(response.data.pagination);
      setPage(currentPage);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load claims report");
    }
  };

  const applyFilters = async () => {
    if (from && to && new Date(from) > new Date(to)) {
      setError("From date cannot be after To date");
      return;
    }

    await fetchDashboard();
    await fetchClaims(1);
  };

  useEffect(() => {
    fetchDashboard();
    fetchClaims(1);
  }, []);

  if (loading && !overview.totalClaims) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Insurance Dashboard</h1>
          <p>Overview of insurance claims and approvals</p>
        </div>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      <div className="dashboard-filters">
        <div>
          <label>From date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>

        <div>
          <label>To date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>

        <button onClick={applyFilters}>Apply Filters</button>

        <button
          className="reset-button"
          onClick={() => {
            const emptyFilters = {
              from: "",
              to: "",
              status: "",
            };

            setFrom("");
            setTo("");
            setStatus("");

            fetchDashboard(emptyFilters);
            fetchClaims(1, emptyFilters);
          }}
        >
          Reset
        </button>
      </div>

      <div className="dashboard-stats-grid">
  {isSuperAdmin ? (
    <>
      <StatCard
        title="Total Claims"
        value={overview.totalClaims || 0}
      />

      <StatCard
        title="Under Review"
        value={overview.underReviewClaims || 0}
      />

      <StatCard
        title="Approved Claims"
        value={overview.approvedClaims || 0}
      />

      <StatCard
        title="Rejected Claims"
        value={overview.rejectedClaims || 0}
      />
    </>
  ) : (
    <>
      <StatCard title="Total Claims" value={overview.totalClaims || 0} />

      <StatCard title="Draft Claims" value={overview.draftClaims || 0} />

      <StatCard title="Under Review" value={overview.underReviewClaims || 0} />

      <StatCard
        title="Information Requested"
        value={overview.infoRequestedClaims || 0}
      />

      <StatCard
        title="Approved Claims"
        value={overview.approvedClaims || 0}
      />

      <StatCard
        title="Rejected Claims"
        value={overview.rejectedClaims || 0}
      />

      <StatCard
        title="Requested Amount"
        value={formatAmount(overview.totalRequestedAmount)}
      />

      <StatCard
        title="Approved Amount"
        value={formatAmount(overview.totalApprovedAmount)}
      />
    </>
  )}
</div>

{!isSuperAdmin && (
  <div className="dashboard-extra-stats">
    <div>
      <span>Average Processing Time</span>
      <strong>{overview.averageProcessingTimeHours || 0} hours</strong>
    </div>

    <div>
      <span>Overdue Claims</span>
      <strong>{deadlines.overdue?.length || 0}</strong>
    </div>

    <div>
      <span>Approaching Deadlines</span>
      <strong>{deadlines.approaching?.length || 0}</strong>
    </div>
  </div>
)}

      <div className="dashboard-extra-stats">
        <div>
          <span>Average Processing Time</span>
          <strong>{overview.averageProcessingTimeHours || 0} hours</strong>
        </div>

        <div>
          <span>Overdue Claims</span>
          <strong>{deadlines.overdue?.length || 0}</strong>
        </div>

        <div>
          <span>Approaching Deadlines</span>
          <strong>{deadlines.approaching?.length || 0}</strong>
        </div>
      </div>
      {!isSuperAdmin && (
        <>
      <div className="dashboard-charts-grid">
        <section className="dashboard-panel">
          <h3>Daily Claims Trend</h3>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="totalClaims"
                name="Total Claims"
                stroke="#2563eb"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="approvedClaims"
                name="Approved"
                stroke="#16a34a"
              />
              <Line
                type="monotone"
                dataKey="rejectedClaims"
                name="Rejected"
                stroke="#dc2626"
              />
            </LineChart>
          </ResponsiveContainer>
        </section>

        <section className="dashboard-panel">
          <h3>Product-wise Claims</h3>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={products}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="productName"
                interval={0}
                angle={-15}
                textAnchor="end"
                height={65}
              />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="totalClaims" name="Total Claims" fill="#2563eb" />
              <Bar dataKey="approvedClaims" name="Approved" fill="#16a34a" />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      <div className="dashboard-deadlines-grid">
        <section className="dashboard-panel">
          <h3>Overdue Claims</h3>

          {deadlines.overdue?.length ? (
            deadlines.overdue.map((claim) => (
              <div className="deadline-item" key={claim._id}>
                <strong>{claim.claimNumber}</strong>
                <span>{claim.customerId?.name}</span>
                <small>Due: {new Date(claim.dueAt).toLocaleDateString()}</small>
              </div>
            ))
          ) : (
            <p>No overdue claims</p>
          )}
        </section>

        <section className="dashboard-panel">
          <h3>Approaching Deadlines</h3>

          {deadlines.approaching?.length ? (
            deadlines.approaching.map((claim) => (
              <div className="deadline-item" key={claim._id}>
                <strong>{claim.claimNumber}</strong>
                <span>{claim.customerId?.name}</span>
                <small>Due: {new Date(claim.dueAt).toLocaleDateString()}</small>
              </div>
            ))
          ) : (
            <p>No approaching deadlines</p>
          )}
        </section>
      </div>
      </>
      )}

      <section className="dashboard-panel claims-report">
        <div className="report-header">
        <h3>{isSuperAdmin ? "Recent Claims" : "Claims Report"}</h3>

          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="INFO_REQUESTED">Info Requested</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <button onClick={() => fetchClaims(1)}>Search</button>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Claim Number</th>
                <th>Customer</th>
                <th>Product</th>
                <th>Requested Amount</th>
                <th>Status</th>
                <th>Created At</th>
              </tr>
            </thead>

            <tbody>
              {claims.length ? (
                claims.map((claim) => (
                  <tr key={claim._id}>
                    <td>{claim.claimNumber}</td>
                    <td>{claim.customerId?.name || "-"}</td>
                    <td>{claim.productId?.name || "-"}</td>
                    <td>{formatAmount(claim.requestedAmount)}</td>
                    <td>
                      <span className={`status-${claim.status.toLowerCase()}`}>
                        {claim.status.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td>{new Date(claim.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">No claims found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {!isSuperAdmin && (

        <div className="pagination">
          <button disabled={page <= 1} onClick={() => fetchClaims(page - 1)}>
            Previous
          </button>

          <span>
            Page {pagination.page || 1} of {pagination.totalPages || 1}
          </span>

          <button
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => fetchClaims(page + 1)}
          >
            Next
          </button>
        </div>
        )}
      </section>
    </div>
  );
}
