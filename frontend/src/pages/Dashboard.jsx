import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Dashboard() {
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const load = async () => {
    try {
      const res = await api.get("/accounts/");
      const acc = res.data[0];
      setAccount(acc);
      const tx = await api.get(`/transactions/account/${acc.id}`);
      setTransactions(tx.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) logout();
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (request, success) => {
    setMessage("");
    try {
      await request();
      setIsError(false);
      setMessage(success);
      setAmount("");
      setToAccount("");
      setTransferAmount("");
      await load();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setIsError(true);
      setMessage(typeof detail === "string" ? detail : "Something went wrong");
    }
  };

  const deposit = () =>
    run(() => api.post("/transactions/deposit", { account_id: account.id, amount: Number(amount) }), "Deposit successful");

  const withdraw = () =>
    run(() => api.post("/transactions/withdraw", { account_id: account.id, amount: Number(amount) }), "Withdrawal successful");

  const transfer = (e) => {
    e.preventDefault();
    run(
      () => api.post("/transactions/transfer", {
        from_account_id: account.id,
        to_account_number: toAccount,
        amount: Number(transferAmount),
      }),
      "Transfer successful"
    );
  };

  if (!account) return <div className="card"><p>Loading...</p></div>;

  return (
    <div className="card wide">
      <div className="topbar">
        <h2>BankApp</h2>
        <button className="link" onClick={logout}>Logout</button>
      </div>

      <div className="balance-box">
        <div className="small">{account.type} account &nbsp; {account.account_number}</div>
        <div className="balance">Rs. {account.balance.toFixed(2)}</div>
        <div className="small">Status: {account.status}</div>
      </div>

      {message && <p className={isError ? "error" : "success"}>{message}</p>}

      <h3>Deposit / Withdraw</h3>
      <div className="row">
        <input type="number" min="0" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button className="primary" onClick={deposit}>Deposit</button>
        <button className="secondary" onClick={withdraw}>Withdraw</button>
      </div>

      <h3>Transfer funds</h3>
      <form className="row" onSubmit={transfer}>
        <input placeholder="To account number" value={toAccount} onChange={(e) => setToAccount(e.target.value)} required />
        <input type="number" min="0" placeholder="Amount" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} required />
        <button type="submit" className="primary">Transfer</button>
      </form>

      <h3>Recent transactions</h3>
      <table>
        <thead>
          <tr><th>Date</th><th>Type</th><th>Amount</th></tr>
        </thead>
        <tbody>
          {transactions.length === 0 && <tr><td colSpan="3">No transactions yet</td></tr>}
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>{t.timestamp.slice(0, 16).replace("T", " ")}</td>
              <td>{t.type}</td>
              <td>{t.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}