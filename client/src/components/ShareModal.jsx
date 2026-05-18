import { useState, useEffect } from "react";

const BASE_URL = "http://localhost:4000";

export default function ShareModal({ resourceId, resourceType, onClose }) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState("viewer");
  const [expiryHours, setExpiryHours] = useState(24);
  const [isPublic, setIsPublic] = useState(false);
  const [sharedWith, setSharedWith] = useState([]);
  const [linkToken, setLinkToken] = useState(null);
  const [linkPermission, setLinkPermission] = useState("viewer");
  const [expiresAt, setExpiresAt] = useState(null);
  const [expired, setExpired] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => { fetchShareInfo(); }, []);

  async function fetchShareInfo() {
    try {
      const res = await fetch(`${BASE_URL}/share/${resourceType}/${resourceId}`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setSharedWith(data.sharedWith || []);
        setLinkToken(data.linkToken || null);
        setLinkPermission(data.linkPermission || "viewer");
        setExpiresAt(data.expiresAt || null);
        setExpired(data.expired || false);
      }
    } catch (err) { console.error(err); }
  }

  async function handleShareByEmail(e) {
    e.preventDefault();
    setMessage(""); setError("");
    try {
      const res = await fetch(`${BASE_URL}/share/${resourceType}/${resourceId}/email`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, permission }),
      });
      const data = await res.json();
      if (res.ok) { setMessage(data.message); setEmail(""); fetchShareInfo(); }
      else setError(data.error || "Failed to share.");
    } catch { setError("Network error."); }
  }

  async function handleGenerateLink() {
    setMessage(""); setError("");
    try {
      const res = await fetch(`${BASE_URL}/share/${resourceType}/${resourceId}/link`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permission: linkPermission, expiryHours, isPublic }),
      });
      const data = await res.json();
      if (res.ok) { setMessage(data.message); fetchShareInfo(); }
      else setError(data.error || "Failed to generate link.");
    } catch { setError("Network error."); }
  }

  async function handleRevokeLink() {
    try {
      await fetch(`${BASE_URL}/share/${resourceType}/${resourceId}/link`, {
        method: "DELETE", credentials: "include",
      });
      setLinkToken(null); setExpiresAt(null); setExpired(false);
    } catch { setError("Failed to revoke link."); }
  }

  async function handleUpdatePermission(userId, newPermission) {
    try {
      await fetch(`${BASE_URL}/share/${resourceType}/${resourceId}/user/${userId}`, {
        method: "PATCH", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permission: newPermission }),
      });
      fetchShareInfo();
    } catch { setError("Failed to update permission."); }
  }

  async function handleRevokeAccess(userId) {
    try {
      await fetch(`${BASE_URL}/share/${resourceType}/${resourceId}/user/${userId}`, {
        method: "DELETE", credentials: "include",
      });
      fetchShareInfo();
    } catch { setError("Failed to revoke access."); }
  }

  function copyLink() {
    const url = `${window.location.origin}/shared/${linkToken}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const shareUrl = linkToken ? `${window.location.origin}/shared/${linkToken}` : null;

  return (
    <div className="sm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sm-modal">
        <div className="sm-header">
          <h3 className="sm-title">🔗 Share {resourceType === "file" ? "File" : "Folder"}</h3>
          <button className="sm-close" onClick={onClose}>✕</button>
        </div>

        {message && <div className="sm-success">{message}</div>}
        {error && <div className="sm-error">{error}</div>}

        {}
        <div className="sm-section">
          <h4 className="sm-section-title">Share with people</h4>
          <form onSubmit={handleShareByEmail} className="sm-email-form">
            <input
              className="sm-input" type="email" placeholder="Email address"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
            <select className="sm-select" value={permission} onChange={(e) => setPermission(e.target.value)}>
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
            <button className="sm-btn sm-btn--primary" type="submit">Share</button>
          </form>
        </div>

        {}
        {sharedWith.length > 0 && (
          <div className="sm-section">
            <h4 className="sm-section-title">People with access</h4>
            {sharedWith.map((u) => (
              <div key={u.userId} className="sm-user-row">
                <span className="sm-user-name">{u.name || u.email}</span>
                <select
                  className="sm-select sm-select--sm"
                  value={u.permission}
                  onChange={(e) => handleUpdatePermission(u.userId, e.target.value)}
                >
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                </select>
                <button className="sm-revoke-btn" onClick={() => handleRevokeAccess(u.userId)}>Remove</button>
              </div>
            ))}
          </div>
        )}

        {}
        <div className="sm-section">
          <h4 className="sm-section-title">Shareable link</h4>
          <div className="sm-link-options">
            <select className="sm-select" value={linkPermission} onChange={(e) => setLinkPermission(e.target.value)}>
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
            <select className="sm-select" value={expiryHours} onChange={(e) => setExpiryHours(Number(e.target.value))}>
              <option value={1}>Expires in 1 hour</option>
              <option value={24}>Expires in 24 hours</option>
              <option value={168}>Expires in 7 days</option>
              <option value={0}>Never expires</option>
            </select>
            <label className="sm-checkbox-label">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              Public
            </label>
            <button className="sm-btn sm-btn--primary" onClick={handleGenerateLink}>
              {linkToken && !expired ? "Regenerate" : "Generate Link"}
            </button>
          </div>

          {linkToken && !expired && shareUrl && (
            <div className="sm-link-box">
              <span className="sm-link-url">{shareUrl}</span>
              <button className="sm-btn sm-btn--sm" onClick={copyLink}>
                {copied ? "✓ Copied" : "Copy"}
              </button>
              <button className="sm-btn sm-btn--danger-sm" onClick={handleRevokeLink}>Revoke</button>
            </div>
          )}

          {expiresAt && !expired && (
            <p className="sm-expiry">Expires: {new Date(expiresAt).toLocaleString()}</p>
          )}
          {expired && <p className="sm-expired">⚠️ This link has expired. Generate a new one.</p>}
        </div>
      </div>
    </div>
  );
}
