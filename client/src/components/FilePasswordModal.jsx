import { useState } from "react";
import "./FilePasswordModal.css";

const BASE_URL = "http://localhost:4000";

export default function FilePasswordModal({ fileId, fileName, onClose }) {
  const [mode, setMode] = useState("set"); 
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit() {
    setError("");
    setSuccess("");

    if (mode === "set") {
      if (password.length < 4) return setError("Password must be at least 4 characters.");
      if (password !== confirm) return setError("Passwords do not match.");
    }

    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/file/${fileId}/password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: mode === "remove" ? "" : password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(data.message);
      setTimeout(onClose, 1200);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fpm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fpm-modal">
        <div className="fpm-header">
          <span className="fpm-icon">🔒</span>
          <div>
            <h3 className="fpm-title">File Password</h3>
            <p className="fpm-subtitle">{fileName}</p>
          </div>
          <button className="fpm-close" onClick={onClose}>✕</button>
        </div>

        <div className="fpm-tabs">
          <button className={`fpm-tab ${mode === "set" ? "fpm-tab--active" : ""}`} onClick={() => setMode("set")}>Set Password</button>
          <button className={`fpm-tab ${mode === "remove" ? "fpm-tab--active" : ""}`} onClick={() => setMode("remove")}>Remove Password</button>
        </div>

        <div className="fpm-body">
          {mode === "set" ? (
            <>
              <label className="fpm-label">New Password</label>
              <input
                className="fpm-input"
                type="password"
                placeholder="Enter password (min 4 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label className="fpm-label">Confirm Password</label>
              <input
                className="fpm-input"
                type="password"
                placeholder="Confirm password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              />
            </>
          ) : (
            <p className="fpm-warn">This will remove password protection from this file. Anyone with access will be able to open it.</p>
          )}

          {error && <div className="fpm-error">{error}</div>}
          {success && <div className="fpm-success">{success}</div>}

          <button className="fpm-btn" onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving…" : mode === "set" ? "Set Password" : "Remove Password"}
          </button>
        </div>
      </div>
    </div>
  );
}
