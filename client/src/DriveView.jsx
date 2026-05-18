import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  connectGoogleDrive,
  checkDriveStatus,
  disconnectDrive,
  getDriveFiles,
  downloadDriveFile,
} from "./apis/googleDrive";
import "./DriveView.css";

function getFileEmoji(mimeType = "") {
  if (mimeType.startsWith("image/")) return "🖼️";
  if (mimeType.startsWith("video/")) return "🎬";
  if (mimeType.startsWith("audio/")) return "🎵";
  if (mimeType.includes("pdf")) return "📄";
  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    mimeType.includes("csv")
  )
    return "📊";
  if (
    mimeType.includes("presentation") ||
    mimeType.includes("powerpoint")
  )
    return "📊";
  if (
    mimeType.includes("document") ||
    mimeType.includes("word") ||
    mimeType.includes("text")
  )
    return "📝";
  if (
    mimeType.includes("javascript") ||
    mimeType.includes("json") ||
    mimeType.includes("html") ||
    mimeType.includes("css") ||
    mimeType.includes("python") ||
    mimeType.includes("java")
  )
    return "💻";
  if (mimeType.includes("zip") || mimeType.includes("compressed"))
    return "🗜️";
  if (mimeType.includes("folder")) return "📁";
  return "📎";
}

function formatSize(bytes) {
  if (!bytes) return "";
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

const FILTERS = [
  { label: "All Files", value: "" },
  { label: "Images", value: "images" },
  { label: "Code / Text", value: "code" },
];

function DriveView() {
  const navigate = useNavigate();

  const [connected, setConnected] = useState(null); 
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("");
  const [error, setError] = useState("");

  
  useEffect(() => {
    (async () => {
      try {
        const data = await checkDriveStatus();
        if (data.error) {
          
          navigate("/login");
          return;
        }
        setConnected(data.connected);
        if (data.connected) {
          loadFiles("");
        }
      } catch {
        navigate("/login");
      }
    })();
  }, []);

  
  async function loadFiles(filter) {
    setLoading(true);
    setError("");
    try {
      const data = await getDriveFiles(filter);
      if (data.error) {
        if (data.error.includes("expired") || data.error.includes("not connected")) {
          setConnected(false);
        } else {
          setError(data.error);
        }
        setFiles([]);
      } else {
        setFiles(data.files || []);
      }
    } catch {
      setError("Failed to load files. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleFilterChange(filter) {
    setActiveFilter(filter);
    loadFiles(filter);
  }

  async function handleConnect() {
    await connectGoogleDrive(); 
  }

  async function handleDisconnect() {
    await disconnectDrive();
    setConnected(false);
    setFiles([]);
  }

  
  if (connected === null) {
    return (
      <div className="drive-view">
        <p className="drive-status-msg">Checking connection...</p>
      </div>
    );
  }

  
  if (!connected) {
    return (
      <div className="drive-view">
        <div className="drive-header">
          <h1>Google Drive</h1>
          <Link to="/" className="back-link">
            ← Back to My Drive
          </Link>
        </div>
        <div className="drive-connect-screen">
          <div className="drive-icon-large">☁️</div>
          <h2>Connect Google Drive</h2>
          <p>
            Connect your Google Drive account to browse and download your
            images and files directly from this app.
          </p>
          <button className="drive-connect-btn" onClick={handleConnect}>
            <span>🔗</span> Connect Google Drive
          </button>
        </div>
      </div>
    );
  }

  
  return (
    <div className="drive-view">
      <div className="drive-header">
        <h1>Google Drive</h1>
        <div className="drive-header-actions">
          <Link to="/" className="back-link">
            ← Back to My Drive
          </Link>
          <button
            className="primary-button"
            onClick={() => loadFiles(activeFilter)}
            disabled={loading}
          >
            🔄 Refresh
          </button>
          <button className="disconnect-btn" onClick={handleDisconnect}>
            Disconnect
          </button>
        </div>
      </div>

      {}
      <div className="filter-tabs">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            className={`filter-tab ${activeFilter === f.value ? "active" : ""}`}
            onClick={() => handleFilterChange(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {}
      {error && <div className="drive-error">⚠️ {error}</div>}

      {}
      {loading && (
        <p className="drive-status-msg">Loading files from Google Drive...</p>
      )}

      {}
      {!loading && !error && files.length === 0 && (
        <p className="drive-status-msg">
          No files found.{" "}
          {activeFilter ? "Try switching to 'All Files'." : ""}
        </p>
      )}

      {}
      {!loading && files.length > 0 && (
        <div className="drive-grid">
          {files.map((file) => (
            <div className="drive-card" key={file.id}>
              {}
              <div className="drive-card-thumb">
                {file.thumbnailLink ? (
                  <img src={file.thumbnailLink} alt={file.name} />
                ) : (
                  <span>{getFileEmoji(file.mimeType)}</span>
                )}
              </div>

              {}
              <div className="drive-card-body">
                <div className="drive-card-name" title={file.name}>
                  {file.name}
                </div>
                {file.size && (
                  <div className="drive-card-meta">
                    {formatSize(parseInt(file.size))}
                  </div>
                )}

                {}
                <button
                  className="drive-card-download"
                  onClick={() => downloadDriveFile(file.id)}
                >
                  ⬇️ Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DriveView;
