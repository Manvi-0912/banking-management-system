import { useEffect, useState } from "react";
import api from "../api";

const LABEL = { deposit: "Deposit", withdraw: "Withdrawal", transfer_in: "Transfer received", transfer_out: "Transfer sent" };

export default function History() {
  const [txs, setTxs] = useState([]);
  const [type, setType] = useState("");
  const [accountId, setAccountId] = useState(null);
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    api
      .get("/accounts/")
      .then((r) => {
        setAccounts(r.data);
        const saved = Number(localStorage.getItem("accountId"));
        const found = r.data.find((a) => a.id === saved) || r.data[0];
        setAccountId(found.id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!accountId) return;
    api
      .get(`/transactions/account/${accountId}`, { params: type ? { type } : {} })
      .then((r) => setTxs(r.data))
      .catch(() => {});
  }, [accountId, type]);

  const downloadStatement = () => {
    const acc = accounts.find((a) => a.id === accountId);
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ["BankApp account statement"],
      ["Account number", acc ? acc.account_number : ""],
      ["Account type", acc ? acc.type : ""],
      ["Current balance (Rs.)", acc ? Number(acc.balance).toFixed(2) : ""],
      ["Generated on", new Date().toLocaleString()],
      [],
      ["Date", "Type", "Amount (Rs.)"],
      ...txs.map((t) => [
        t.timestamp.slice(0, 16).replace("T", " "),
        LABEL[t.type] || t.type,
        Number(t.amount).toFixed(2),
      ]),
    ];
    const csv = "\uFEFF" + lines.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `statement_${acc ? acc.account_number : "account"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel">
      <div className="toolbar">
        <h3 style={{ margin: 0 }}>Transaction history</h3>
        {accounts.length > 1 && (
          <select
            value={accountId || ""}
            onChange={(e) => {
              const id = Number(e.target.value);
              localStorage.setItem("accountId", id);
              setAccountId(id);
            }}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.type} - {a.account_number}
              </option>
            ))}
          </select>
        )}
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          <option value="deposit">Deposit</option>
          <option value="withdraw">Withdrawal</option>
          <option value="transfer_in">Transfer received</option>
          <option value="transfer_out">Transfer sent</option>
        </select>
        <button type="button" className="small" onClick={downloadStatement}>
          Download statement (CSV)
        </button>
      </div>
      <table>
        <thead>
          <tr><th>Date</th><th>Type</th><th>Amount</th></tr>
        </thead>
        <tbody>
          {txs.length === 0 && <tr><td colSpan="3">No transactions</td></tr>}
          {txs.map((t) => (
            <tr key={t.id}>
              <td>{t.timestamp.slice(0, 16).replace("T", " ")}</td>
              <td>{LABEL[t.type]}</td>
              <td>Rs. {t.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}