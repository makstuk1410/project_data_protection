import { useEffect, useState } from "react";
import api from "./api";
import SendMessage from "./SendMessage";
import TwoFA from "./TwoFA";

export default function Inbox({ onLogout }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showTwoFA, setShowTwoFA] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/messages/inbox");
      setMessages(res.data);
    } catch {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const download = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:3000/messages/attachment/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) return alert("Brak załącznika lub brak dostępu");

      const disposition = res.headers.get("content-disposition") || "";
      let filename = "attachment";
      const m = disposition.match(/filename="?([^";]+)"?/);
      if (m) filename = m[1];

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("Błąd pobierania załącznika");
    }
  };

  const markRead = async (id) => {
    try {
      await api.post(`/messages/read/${id}`);
      load();
    } catch {}
  };

  const del = async (id) => {
    if (!confirm("Usuń wiadomość?")) return;
    try {
      await api.delete(`/messages/${id}`);
      load();
    } catch {
      alert("Błąd usuwania");
    }
  };

  return (
    <div className="inbox">
      <div className="inbox-header">
        <h2>Inbox</h2>
        <div>
          <button className="btn" onClick={load}>Odśwież</button>
          <button className="btn" onClick={() => setShowTwoFA(s => !s)}>{showTwoFA ? 'Zamknij 2FA' : 'Ustaw 2FA'}</button>
          <button className="btn" onClick={onLogout}>Wyloguj</button>
        </div>
      </div>

      {showTwoFA && (
        <div style={{ marginBottom: 12 }}>
          <TwoFA onEnabled={() => { setShowTwoFA(false); load(); }} />
        </div>
      )}

      <SendMessage onSent={load} />

      {loading && <p>Ładowanie...</p>}

      <div className="messages">
        {messages.length === 0 && !loading && <p>Brak wiadomości</p>}

        {messages.map(m => (
          <div key={m.id} className={`message ${m.is_read ? 'read' : 'unread'}`}>
            <div className="meta">
              <span><b>Od:</b> {m.sender_id}</span>
              <span className="muted">ID: {m.id}</span>
            </div>
            <div className="content">{m.content}</div>
            <div className="actions">
              <button className="small" onClick={() => markRead(m.id)}>Oznacz jako przeczytane</button>
              <button className="small" onClick={() => del(m.id)}>Usuń</button>
              <button className="small" onClick={() => download(m.id)}>Pobierz załącznik</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
