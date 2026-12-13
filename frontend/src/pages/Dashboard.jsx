import { useEffect, useState } from "react";
import api from "../api";

const IN_TYPES = ["deposit", "transfer_in"];
const LABEL = { deposit: "Deposit", withdraw: "Withdrawal", transfer_in: "Transfer received", transfer_out: "Transfer sent" };

export default function Dashboard() {
  const [account, setAccount] = useState(null);
  const [txs, setTxs] = useState([]);
  const [action, setAction] = useState("");
  const [amount, setAmount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [msg, setMsg] = useState({ text: "", error: false });

  const load = async () => {
    try {
      const res = await api.get("/accounts/");
      const acc = res.data[0];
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