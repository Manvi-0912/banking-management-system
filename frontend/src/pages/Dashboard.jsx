import { useEffect, useState } from "react";
import api from "../api";

const IN_TYPES = ["deposit", "transfer_in"];
const LABEL = { deposit: "Deposit", withdraw: "Withdrawal", transfer_in: "Transfer received", transfer_out: "Transfer sent" };

export default function Dashboard() {
  const [account, setAccount] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [newType, setNewType] = useState("savings");
  const [txs, setTxs] = useState([]);
  const [action, setAction] = useState("");
  const [amount, setAmount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [msg, setMsg] = useState({ text: "", error: false });

  const load = async (preferId) => {
    try {
      const res = await api.get("/accounts/");
      setAccounts(res.data);
      const acc = res.data.find((a) => a.id === (preferId ?? selectedId ?? Number(localStorage.getItem("accountId")))) || res.data[0];
      setSelectedId(acc.id);
      localStorage.setItem("accountId", acc.id);
      setAccount(acc);
      const t = await api.get(`/transactions/account/${acc.id}`);
      setTxs(t.data);
    } catch (err) {
      if ([401, 403].includes(err.response?.status)) {
        localStorage.removeItem("token");
        window.location.href = "/login";
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const value = Number(amount);
      if (action === "send") {
        await api.post("/transactions/transfer", { from_account_id: account.id, to_account_number: toAccount, amount: value });
      } else {
        const path = action === "add" ? "/transactions/deposit" : "/transactions/withdraw";
        await api.post(path, { account_id: account.id, amount: value });
      }
      setMsg({ text: "Done", error: false });
      setAmount("");
      setToAccount("");
      setAction("");
      await load();
    } catch (err) {
      const d = err.response?.data?.detail;
      setMsg({ text: typeof d === "string" ? d : "Something went wrong", error: true });
    }
  };

  const openAccount = async () => {
    try {
      const res = await api.post("/accounts/", { type: newType });
      setMsg({ text: "New account opened", error: false });
      await load(res.data.id);
    } catch (err) {
      const d = err.response?.data?.detail;
      setMsg({ text: typeof d === "string" ? d : "Could not open account", error: true });
    }
  };

  if (!account) return <p className="muted">Loading...</p>;

  const moneyIn = txs.filter((t) => IN_TYPES.includes(t.type)).reduce((s, t) => s + t.amount, 0);
  const moneyOut = txs.filter((t) => !IN_TYPES.includes(t.type)).reduce((s, t) => s + t.amount, 0);
  const total = moneyIn + moneyOut;
  const inPct = total ? (moneyIn / total) * 100 : 0;
  const donut = total ? `conic-gradient(var(--green) 0 ${inPct}%, var(--red) ${inPct}% 100%)` : "var(--line)";

  return (
    <div className="grid">
      <div className="panel">
        <div className="muted">Welcome to your dashboard</div>
        <div className="balance">Rs. {account.balance.toFixed(2)}</div>
        <div className="muted">{account.type} account · {account.account_number}</div>
        <div className="muted">Status: {account.status}</div>
        {accounts.length > 1 && (
          <select
            value={account.id}
            onChange={(e) => {
              setMsg({ text: "", error: false });
              setAction("");
              load(Number(e.target.value));
            }}
            style={{ marginTop: 12, width: "100%" }}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.type} - {a.account_number}
              </option>
            ))}
          </select>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <select value={newType} onChange={(e) => setNewType(e.target.value)}>
            <option value="savings">Savings</option>
            <option value="current">Current</option>
          </select>
          <button type="button" className="small" onClick={openAccount}>Open new account</button>
        </div>
      </div>

      <div className="panel">
        <h3>Quick actions</h3>
        <div className="qa">
          <button className={"send" + (action === "send" ? " on" : "")} onClick={() => setAction("send")}>Send</button>
          <button className={"add" + (action === "add" ? " on" : "")} onClick={() => setAction("add")}>Add money</button>
          <button className={"wd" + (action === "wd" ? " on" : "")} onClick={() => setAction("wd")}>Withdraw</button>
        </div>
        {action && (
          <form className="actionform" onSubmit={submit}>
            {action === "send" && (
              <input placeholder="To account number" value={toAccount} onChange={(e) => setToAccount(e.target.value)} required />
            )}
            <input type="number" min="1" step="any" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            <button className="primary" type="submit">Confirm</button>
          </form>
        )}
        {msg.text && <p className={msg.error ? "error" : "success"}>{msg.text}</p>}
      </div>

      <div className="panel">
        <h3>Money flow</h3>
        <div className="donut" style={{ background: donut }}>
          <div>{total ? `${Math.round(inPct)}% in` : "No data"}</div>
        </div>
        <div className="legend">
          <span style={{ color: "var(--green)" }}>In: {moneyIn.toFixed(2)}</span>
          <span style={{ color: "var(--red)" }}>Out: {moneyOut.toFixed(2)}</span>
        </div>
      </div>

      <div className="panel span3">
        <h3>Recent transactions</h3>
        {txs.length === 0 && <p className="muted">No transactions yet</p>}
        {txs.slice(0, 6).map((t) => {
          const isIn = IN_TYPES.includes(t.type);
          return (
            <div className="tx" key={t.id}>
              <div className={"ico " + (isIn ? "in" : "out")}>{isIn ? "↓" : "↑"}</div>
              <div className="grow">
                <div>{LABEL[t.type]}</div>
                <div className="muted">{t.timestamp.slice(0, 16).replace("T", " ")}</div>
              </div>
              <div className={"amt " + (isIn ? "in" : "out")}>{isIn ? "+" : "-"} Rs. {t.amount.toFixed(2)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}