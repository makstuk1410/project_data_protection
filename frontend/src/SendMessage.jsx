import { useState } from "react";
import api from "./api";

export default function SendMessage({ onSent }) {
  const [receiver, setReceiver] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const res = await api.post("/messages/send", {
        receiverEmail: receiver,
        content,
      });

      // if server returned id, upload attachment directly
      const messageId = res.data?.id;

      if (file && messageId) {
        const form = new FormData();
        form.append("file", file, file.name);
        await api.post(`/messages/${messageId}/attachment`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      alert("Wiadomość wysłana");
      setContent("");
      setFile(null);
      setReceiver("");
      onSent();
    } catch (e) {
      alert(e?.response?.data?.error || "Błąd wysyłania");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="send">
      <h3>Nowa wiadomość</h3>
      <input placeholder="email odbiorcy" value={receiver} onChange={e => setReceiver(e.target.value)} />
      <textarea placeholder="Treść wiadomości" value={content} onChange={e => setContent(e.target.value)} />
      <div className="row">
        <input type="file" onChange={e => setFile(e.target.files[0])} />
        <button className="btn" onClick={send} disabled={sending}>Wyślij</button>
      </div>
    </div>
  );
}
