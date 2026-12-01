import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080";
const categories = {
  income: ["Gaji", "Freelance", "Investasi", "Lainnya"],
  expense: ["Makanan", "Transportasi", "Belanja", "Tagihan", "Hiburan", "Lainnya"],
};
const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function App() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    description: "",
    amount: "",
    type: "expense",
    category: "Makanan",
    date: new Date().toISOString().slice(0, 10),
  });

  async function loadTransactions() {
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/transactions`);
      if (!response.ok) throw new Error("Gagal memuat transaksi.");
      setTransactions(await response.json());
      setError("");
    } catch {
      setError("Backend belum terhubung. Jalankan server Go di port 8080.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  const totals = useMemo(
    () =>
      transactions.reduce(
        (result, transaction) => {
          result[transaction.type] += transaction.amount;
          return result;
        },
        { income: 0, expense: 0 },
      ),
    [transactions],
  );
  const balance = totals.income - totals.expense;

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "type" ? { category: categories[value][0] } : {}),
    }));
  }

  async function addTransaction(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      if (!response.ok) throw new Error("Tidak dapat menyimpan transaksi.");
      const saved = await response.json();
      setTransactions((current) => [saved, ...current]);
      setForm((current) => ({ ...current, description: "", amount: "" }));
    } catch (requestError) {
      setError(requestError.message || "Gagal menyimpan transaksi. Periksa koneksi backend.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteTransaction(id) {
    try {
      const response = await fetch(`${API}/api/transactions/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Tidak dapat menghapus transaksi.");
      setTransactions((current) => current.filter((item) => item.id !== id));
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Gagal menghapus transaksi.");
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Dompetku beranda">
          <span className="brand-mark">D</span>
          <span>dompetku</span>
        </a>
        <span className="topbar-note"><span className="live-dot" /> Keuangan lebih teratur</span>
      </header>

      <section className="welcome">
        <div>
          <p className="eyebrow">RINGKASAN KEUANGAN</p>
          <h1>Uangmu, lebih <span>terarah.</span></h1>
          <p className="welcome-copy">Pantau pemasukan dan pengeluaranmu dalam satu tempat.</p>
        </div>
        <div className="date-chip">{new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date())}</div>
      </section>

      <section className="summary-grid" aria-label="Ringkasan saldo">
        <article className="summary-card balance-card">
          <div className="card-label"><span>Saldo saat ini</span><span className="card-icon">↗</span></div>
          <p className="summary-amount">{rupiah.format(balance)}</p>
          <p className="summary-hint">Total pemasukan dikurangi pengeluaran</p>
        </article>
        <article className="summary-card">
          <div className="card-label"><span>Total pemasukan</span><span className="card-icon income-icon">↓</span></div>
          <p className="summary-amount">{rupiah.format(totals.income)}</p>
          <p className="summary-hint">Uang yang kamu terima</p>
        </article>
        <article className="summary-card">
          <div className="card-label"><span>Total pengeluaran</span><span className="card-icon expense-icon">↑</span></div>
          <p className="summary-amount">{rupiah.format(totals.expense)}</p>
          <p className="summary-hint">Uang yang sudah kamu gunakan</p>
        </article>
      </section>

      <div className="content-grid">
        <section className="panel transaction-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">AKTIVITAS</p><h2>Transaksi terbaru</h2></div>
            <span className="count-pill">{transactions.length} transaksi</span>
          </div>
          {error && <div className="notice" role="alert">{error}</div>}
          {loading ? (
            <div className="empty-state"><span className="empty-icon">◌</span><p>Memuat transaksi...</p></div>
          ) : transactions.length === 0 ? (
            <div className="empty-state"><span className="empty-icon">＋</span><strong>Belum ada transaksi</strong><p>Catat transaksi pertamamu lewat formulir.</p></div>
          ) : (
            <ul className="transaction-list">
              {transactions.map((transaction) => (
                <li className="transaction-row" key={transaction.id}>
                  <span className={`transaction-icon ${transaction.type}`}>
                    {transaction.type === "income" ? "↓" : "↗"}
                  </span>
                  <div className="transaction-info">
                    <strong>{transaction.description}</strong>
                    <span>{transaction.category} <i>·</i> {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(`${transaction.date}T00:00:00`))}</span>
                  </div>
                  <strong className={`transaction-amount ${transaction.type}`}>
                    {transaction.type === "income" ? "+" : "−"}{rupiah.format(transaction.amount)}
                  </strong>
                  <button className="delete-button" onClick={() => deleteTransaction(transaction.id)} aria-label={`Hapus ${transaction.description}`} title="Hapus transaksi">×</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel form-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">CATAT SEKARANG</p><h2>Tambah transaksi</h2></div>
          </div>
          <form onSubmit={addTransaction}>
            <label className="field-label">Jenis transaksi</label>
            <div className="type-switch">
              <button type="button" className={form.type === "expense" ? "selected expense-selected" : ""} onClick={() => setForm((current) => ({ ...current, type: "expense", category: categories.expense[0] }))}>Pengeluaran</button>
              <button type="button" className={form.type === "income" ? "selected income-selected" : ""} onClick={() => setForm((current) => ({ ...current, type: "income", category: categories.income[0] }))}>Pemasukan</button>
            </div>
            <label className="field-label" htmlFor="description">Nama transaksi</label>
            <input id="description" name="description" placeholder="Contoh: Belanja bulanan" maxLength="100" value={form.description} onChange={updateForm} required />
            <label className="field-label" htmlFor="amount">Jumlah</label>
            <div className="amount-input"><span>Rp</span><input id="amount" name="amount" type="number" min="1" step="1" placeholder="0" value={form.amount} onChange={updateForm} required /></div>
            <div className="field-row">
              <div><label className="field-label" htmlFor="category">Kategori</label><select id="category" name="category" value={form.category} onChange={updateForm}>{categories[form.type].map((category) => <option key={category}>{category}</option>)}</select></div>
              <div><label className="field-label" htmlFor="date">Tanggal</label><input id="date" name="date" type="date" value={form.date} onChange={updateForm} required /></div>
            </div>
            <button className="submit-button" type="submit" disabled={saving}>{saving ? "Menyimpan..." : "＋  Simpan transaksi"}</button>
          </form>
        </section>
      </div>
      <footer>Dompetku <span>·</span> Mulai langkah kecil untuk masa depan finansial yang lebih baik.</footer>
    </main>
  );
}

export default App;
