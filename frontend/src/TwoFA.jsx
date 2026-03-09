import { useState } from "react";
import api from "./api";

export default function TwoFA({ onEnabled }) {
  const [qr, setQr] = useState(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const setup = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await api.post("/auth/2fa/setup");
      setQr(res.data.qr);
      setMessage("Zeskanuj kod QR w aplikacji 2FA i potwierdź kodem poniżej.");
    } catch (e) {
      setMessage(e?.response?.data?.error || "Błąd podczas ustawiania 2FA");
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    setLoading(true);
    setMessage("");
    try {
      await api.post("/auth/2fa/verify", { token: code });
      setMessage("2FA włączone");
      setQr(null);
      setCode("");
      if (onEnabled) onEnabled();
    } catch (e) {
      setMessage(e?.response?.data?.error || "Błędny kod 2FA");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card twofa">
      <h3>Ustawienia 2FA</h3>
      {!qr && (
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={setup} disabled={loading}>Włącz 2FA</button>
        </div>
      )}

      {qr && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <img src={qr} alt="QR" style={{ maxWidth: 200, borderRadius: 6, background: '#fff' }} />
          <input placeholder="kod 2FA" value={code} onChange={e => setCode(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={verify} disabled={loading}>Potwierdź kod</button>
            <button className="small" onClick={() => { setQr(null); setCode(""); }}>Anuluj</button>
          </div>
        </div>
      )}

      {message && <p className="muted" style={{ marginTop: 8 }}>{message}</p>}
    </div>
  );
}
