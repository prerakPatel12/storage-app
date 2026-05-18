import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StorageDashboard.css";

const BASE_URL = "http://localhost:4000";

const FILE_TYPE_COLORS = {
  ".pdf": "#ef4444",
  ".jpg": "#f59e0b",
  ".jpeg": "#f59e0b",
  ".png": "#10b981",
  ".mp4": "#8b5cf6",
  ".mp3": "#ec4899",
  ".docx": "#3b82f6",
  ".doc": "#3b82f6",
  ".txt": "#6b7280",
  ".zip": "#f97316",
  default: "#94a3b8",
};

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function StorageDashboard() {
  const [storage, setStorage] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const [sRes, aRes, wRes] = await Promise.all([
          fetch(`${BASE_URL}/storage-info`, { credentials: "include" }),
          fetch(`${BASE_URL}/analytics/dashboard`, { credentials: "include" }),
          fetch(`${BASE_URL}/analytics/weekly-report`, { credentials: "include" }),
        ]);

        if (sRes.status === 401) { navigate("/login"); return; }

        setStorage(await sRes.json());
        setAnalytics(await aRes.json());
        setWeekly(await wRes.json());
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [navigate]);

  if (loading) return <div className="sd-loading">Loading dashboard…</div>;

  const usagePct = parseFloat(storage?.usagePercent || 0);

  return (
    <div className="sd-container">
      <div className="sd-header">
        <button className="sd-back" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="sd-title">📊 Storage & Analytics Dashboard</h1>
      </div>

      {}
      <div className="sd-grid">
        <div className="sd-card sd-card--wide">
          <h2 className="sd-card-title">Storage Usage</h2>
          <div className="sd-usage-bar-wrap">
            <div className="sd-usage-bar">
              <div
                className="sd-usage-fill"
                style={{
                  width: `${Math.min(usagePct, 100)}%`,
                  background: usagePct > 80 ? "#ef4444" : usagePct > 60 ? "#f59e0b" : "#10b981",
                }}
              />
            </div>
            <span className="sd-usage-pct">{usagePct}%</span>
          </div>
          <div className="sd-usage-info">
            <span>{formatBytes(storage?.totalBytes || 0)} used</span>
            <span>of {formatBytes(storage?.maxBytes || 0)}</span>
          </div>
          <div className="sd-stats-row">
            <div className="sd-stat">
              <span className="sd-stat-val">{storage?.totalFiles}</span>
              <span className="sd-stat-label">Total Files</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-val">{storage?.totalMB} MB</span>
              <span className="sd-stat-label">Used Storage</span>
            </div>
          </div>
        </div>

        {}
        <div className="sd-card">
          <h2 className="sd-card-title">File Types</h2>
          <div className="sd-type-list">
            {(storage?.fileTypeDistribution || []).slice(0, 8).map((t) => {
              const color = FILE_TYPE_COLORS[t.extension] || FILE_TYPE_COLORS.default;
              const pct = storage.totalBytes > 0 ? ((t.bytes / storage.totalBytes) * 100).toFixed(1) : 0;
              return (
                <div key={t.extension} className="sd-type-row">
                  <span className="sd-type-dot" style={{ background: color }} />
                  <span className="sd-type-name">{t.extension || "unknown"}</span>
                  <div className="sd-type-bar-wrap">
                    <div className="sd-type-bar" style={{ width: `${pct}%`, background: color }} />
                  </div>
                  <span className="sd-type-count">{t.count}</span>
                  <span className="sd-type-size">{formatBytes(t.bytes)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {}
      {weekly && (
        <div className="sd-grid">
          <div className="sd-card">
            <h2 className="sd-card-title">This Week</h2>
            <div className="sd-stats-row sd-stats-row--4">
              {[
                { label: "Uploads", val: weekly.summary.uploads, icon: "⬆️" },
                { label: "Downloads", val: weekly.summary.downloads, icon: "⬇️" },
                { label: "Opens", val: weekly.summary.opens, icon: "👁" },
                { label: "Deletes", val: weekly.summary.deletes, icon: "🗑" },
              ].map((s) => (
                <div key={s.label} className="sd-stat">
                  <span className="sd-stat-icon">{s.icon}</span>
                  <span className="sd-stat-val">{s.val}</span>
                  <span className="sd-stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {}
          <div className="sd-card">
            <h2 className="sd-card-title">Most Opened Files</h2>
            <div className="sd-file-list">
              {(analytics?.mostOpenedFiles || []).map((f) => (
                <div key={f._id} className="sd-file-row">
                  <span className="sd-file-name">{f.name}</span>
                  <span className="sd-file-opens">{f.openCount} opens</span>
                </div>
              ))}
              {(!analytics?.mostOpenedFiles?.length) && (
                <p className="sd-empty">No file activity yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {}
      {analytics?.dailyActivity?.length > 0 && (
        <div className="sd-card sd-card--full">
          <h2 className="sd-card-title">Daily Activity (This Week)</h2>
          <div className="sd-bar-chart">
            {analytics.dailyActivity.map((d) => {
              const maxCount = Math.max(...analytics.dailyActivity.map((x) => x.count), 1);
              return (
                <div key={d._id} className="sd-bar-col">
                  <span className="sd-bar-val">{d.count}</span>
                  <div className="sd-bar" style={{ height: `${(d.count / maxCount) * 100}%` }} />
                  <span className="sd-bar-label">{d._id.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
