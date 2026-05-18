import { useState } from "react";
import "./FilePasswordModal.css";

export default function FileAccessModal({ fileId, fileName, baseUrl, onClose }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleOpen() {
    if (!password.trim()) return setError("Please enter the password.");
    setChecking(true);
    setError("");
    try {
      const res = await fetch(`${baseUrl}/file/${fileId}/verify-password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (data.valid) {
        window.location.href = `${baseUrl}/file/${fileId}?password=${encodeURIComponent(password)}`;
      } else {
        setError("Incorrect password. Please try again.");
      }
    } catch {
      setError("Could not verify password. Check your connection.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="fpm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fpm-modal">
        <div className="fpm-header">
          <span className="fpm-icon">🔒</span>
          <div>
            <h3 className="fpm-title">Password required</h3>
            <p className="fpm-subtitle">{fileName}</p>
          </div>
          <button className="fpm-close" onClick={onClose}>✕</button>
        </div>
        <div className="fpm-body">
          <label className="fpm-label">Enter file password</label>
          <input
            className="fpm-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleOpen()}
            autoFocus
          />
          {error && <div className="fpm-error">{error}</div>}
          <button className="fpm-btn" onClick={handleOpen} disabled={checking}>
            {checking ? "Verifying…" : "Open File"}
          </button>
        </div>
      </div>
    </div>
  );
}
