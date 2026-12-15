import { useEffect, useState } from "react";
import api from "../api";
import { isStaff } from "../auth";

export default function FraudAlerts() {
  const [flags, setFlags] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    api
      .get("/fraud/flags")
      .then((r) => setFlags(r.data))
      .catch(() => setError("Could not load alerts"));

  useEffect(() => {
    if (isStaff()) load();
  }, []);

  const review = async (id) => {
    try {
      await api.post(`/fraud/flags/${id}/review`);
      load();
    } catch {
      setError("Could not mark as reviewed");
    }
  };

  if (!isStaff()) {
    return <div className="panel"><p className="error">Access denied. Employees and admins only.</p></div>;
  }

  const pending = flags.filter((f) => !f.reviewed_by).length;

  return (
    <div className="panel">
      <div className="toolbar">
        <h3 style={{ margin: 0 }}>Flagged transactions</h3>
        <span className="muted">{pending} pending review</span>
      </div>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Account</th><th>Amount</th><th>Risk</th><th>Reason</th><th>Date</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {flags.length === 0 && <tr><td colSpan="6">No flagged transactions</td></tr>}
          {flags.map((f) => (
            <tr key={f.id}>
              <td>{f.account_number}</td>
              <td>Rs. {f.amount.toFixed(2)}</td>
              <td>
                <span className={"badge " + (f.risk_score >= 100 ? "high" : "med")}>
                  {f.risk_score >= 100 ? "High" : "Medium"} ({f.risk_score})
                </span>
              </td>
              <td>{f.reason}</td>
              <td>{f.timestamp.slice(0, 16).replace("T", " ")}</td>
              <td>
                {f.reviewed_by ? (
                  <span className="muted">Reviewed by {f.reviewed_by}</span>
                ) : (
                  <button className="primary small" onClick={() => review(f.id)}>Mark reviewed</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}