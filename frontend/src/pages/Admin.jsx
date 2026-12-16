import { useEffect, useState } from "react";
import api from "../api";

const fmt = (n) => "Rs. " + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2 });

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [s, u] = await Promise.all([api.get("/admin/stats"), api.get("/admin/users")]);
      setStats(s.data);
      setUsers(u.data);
      setError("");
    } catch (e) {
      setError(e.response?.status === 403 ? "Admins only." : "Could not load admin data.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (acc) => {
    const action = acc.status === "frozen" ? "unfreeze" : "freeze";
    try {
      await api.post(`/accounts/${acc.id}/${action}`);
      await load();
    } catch {
      setError("Action failed.");
    }
  };

  if (error) return <div className="panel">{error}</div>;
  if (!stats) return <div className="panel muted">Loading...</div>;

  const cards = [
    ["Users", stats.total_users],
    ["Accounts", stats.total_accounts],
    ["Frozen accounts", stats.frozen_accounts],
    ["Transactions", stats.total_transactions],
    ["Total balance", fmt(stats.total_balance)],
    ["Fraud flags pending", `${stats.pending_flags} / ${stats.total_flags}`],
  ];

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        {cards.map(([label, value]) => (
          <div className="panel" key={label}>
            <div className="muted">{label}</div>
            <h2 style={{ margin: "8px 0 0" }}>{value}</h2>
          </div>
        ))}
      </div>

      <div className="panel" style={{ overflowX: "auto" }}>
        <h3>Users and accounts</h3>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr className="muted" style={{ textAlign: "left" }}>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Account</th>
              <th>Balance</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.flatMap((u) =>
              u.accounts.length === 0
                ? [
                    <tr key={`u${u.id}`}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td colSpan="4" className="muted">No account</td>
                    </tr>,
                  ]
                : u.accounts.map((a) => (
                    <tr key={a.id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>{a.account_number}</td>
                      <td>{fmt(a.balance)}</td>
                      <td>{a.status}</td>
                      <td>
                        <button className="small" onClick={() => toggle(a)}>
                          {a.status === "frozen" ? "Unfreeze" : "Freeze"}
                        </button>
                      </td>
                    </tr>
                  ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}