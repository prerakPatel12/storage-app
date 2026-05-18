import { useState, useEffect } from "react";
import "./AIPanel.css";

const BASE_URL = "http://localhost:4000";

const VIDEO_EXTS = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".flv", ".wmv", ".m4v"];
const AUDIO_EXTS = [".mp3", ".wav", ".ogg", ".aac", ".m4a", ".flac"];

export default function AIPanel({ fileId, fileName }) {
  const ext = fileName?.includes(".") ? "." + fileName.split(".").pop().toLowerCase() : "";
  const isVideoOrAudio = VIDEO_EXTS.includes(ext) || AUDIO_EXTS.includes(ext);

  const tabs = isVideoOrAudio
    ? ["summary", "qa", "notes", "video"]
    : ["summary", "qa", "notes"];

  const [tab, setTab] = useState(isVideoOrAudio ? "video" : "summary");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  
  const [meta, setMeta] = useState(null);
  const [applyingName, setApplyingName] = useState(false);
  const [nameApplied, setNameApplied] = useState(false);

  
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  
  const [notes, setNotes] = useState(null);       
  const [notesStoredAt, setNotesStoredAt] = useState(null);

  
  const [videoNotes, setVideoNotes] = useState(null);
  const [videoProcessing, setVideoProcessing] = useState(false);
  const [videoStoredAt, setVideoStoredAt] = useState(null);
  const [showFullTranscript, setShowFullTranscript] = useState(false);

  
  useEffect(() => {
    loadMeta();
    loadStoredNotes();
    if (isVideoOrAudio) loadStoredVideoNotes();
  }, [fileId]);

  async function api(path, method = "GET", body = null) {
    const opts = { method, credentials: "include", headers: {} };
    if (body) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
    const res = await fetch(`${BASE_URL}${path}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function loadMeta() {
    try { setMeta(await api(`/ai/meta/${fileId}`)); } catch (_) {}
  }

  async function loadStoredNotes() {
    try {
      const data = await api(`/ai/notes/${fileId}`);
      if (data.hasNotes) {
        setNotes(data.notes);
        setNotesStoredAt(data.notes.generatedAt);
      }
    } catch (_) {}
  }

  async function loadStoredVideoNotes() {
    try {
      const data = await api(`/ai/video-notes/${fileId}`);
      if (data.hasVideoNotes) setVideoNotes(data);
    } catch (_) {}
  }

  async function processFile() {
    setLoading(true); setError("");
    try {
      const data = await api(`/ai/process/${fileId}`, "POST");
      setMeta(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function askQuestion() {
    if (!question.trim()) return;
    setLoading(true); setError("");
    try {
      const data = await api(`/ai/ask/${fileId}`, "POST", { question });
      setAnswer(data.answer);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function generateNotes() {
    setLoading(true); setError("");
    try {
      const data = await api(`/ai/notes/${fileId}`, "POST");
      setNotes(data.notes);
      setNotesStoredAt(data.storedAt);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function processVideo() {
    setVideoProcessing(true); setError("");
    try {
      const data = await api(`/ai/video-notes/${fileId}`, "POST");
      setVideoNotes(data);
      setVideoStoredAt(data.storedAt);
    } catch (e) { setError(e.message); }
    finally { setVideoProcessing(false); }
  }

  async function applyName() {
    setApplyingName(true);
    try {
      await api(`/ai/apply-name/${fileId}`, "POST");
      setNameApplied(true);
    } catch (e) { setError(e.message); }
    finally { setApplyingName(false); }
  }

  const tabLabels = { summary: "📋 Summary", qa: "💬 Q&A", notes: "📝 Notes", video: "🎬 Video" };

  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <span className="ai-icon">🤖</span>
        <div>
          <span className="ai-title">AI Assistant</span>
          <span className="ai-filename">{fileName}</span>
        </div>
      </div>

      <div className="ai-tabs">
        {tabs.map((t) => (
          <button key={t} className={`ai-tab ${tab === t ? "ai-tab--active" : ""}`} onClick={() => setTab(t)}>
            {tabLabels[t]}
          </button>
        ))}
      </div>

      {error && <div className="ai-error">{error}</div>}

      {}
      {tab === "summary" && (
        <div className="ai-section">
          {!meta?.aiSummary ? (
            <button className="ai-btn ai-btn--primary" onClick={processFile} disabled={loading}>
              {loading ? "Analyzing…" : "✨ Analyze with AI"}
            </button>
          ) : (
            <>
              <p className="ai-summary">{meta.aiSummary}</p>
              <div className="ai-tags">
                {(meta.aiTags || []).map((tag) => <span key={tag} className="ai-tag">#{tag}</span>)}
              </div>
              {meta.aiSuggestedName && (
                <div className="ai-suggested-name">
                  <span>Suggested name: <strong>{meta.aiSuggestedName}{ext}</strong></span>
                  <button className="ai-btn ai-btn--sm" onClick={applyName} disabled={applyingName || nameApplied}>
                    {nameApplied ? "✓ Applied" : applyingName ? "…" : "Apply"}
                  </button>
                </div>
              )}
              <button className="ai-btn ai-btn--secondary" onClick={processFile} disabled={loading}>
                {loading ? "Re-analyzing…" : "🔄 Re-analyze"}
              </button>
            </>
          )}
        </div>
      )}

      {}
      {tab === "qa" && (
        <div className="ai-section">
          <div className="ai-qa-input">
            <input
              className="ai-input" placeholder="Ask a question about this file…"
              value={question} onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && askQuestion()}
            />
            <button className="ai-btn ai-btn--primary" onClick={askQuestion} disabled={loading || !question.trim()}>
              {loading ? "…" : "Ask"}
            </button>
          </div>
          {answer && (
            <div className="ai-answer">
              <div className="ai-answer-label">Answer</div>
              <div className="ai-answer-text">{answer}</div>
            </div>
          )}
        </div>
      )}

      {}
      {tab === "notes" && (
        <div className="ai-section">
          {notes ? (
            <>
              {notesStoredAt && (
                <div className="ai-stored-badge">
                  ✅ Stored in database · {new Date(notesStoredAt).toLocaleDateString()}
                </div>
              )}

              <div className="ai-notes-block">
                <h4 className="ai-notes-heading">📄 Summary</h4>
                <p className="ai-notes-text">{notes.summary}</p>
              </div>

              <div className="ai-notes-block">
                <h4 className="ai-notes-heading">🔑 Key Points</h4>
                <ul className="ai-notes-list">
                  {(notes.keyPoints || []).map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>

              <div className="ai-notes-block">
                <h4 className="ai-notes-heading">❓ Important Questions</h4>
                <ol className="ai-notes-list">
                  {(notes.importantQuestions || []).map((q, i) => <li key={i}>{q}</li>)}
                </ol>
              </div>

              <button className="ai-btn ai-btn--secondary" onClick={generateNotes} disabled={loading}>
                {loading ? "Regenerating…" : "🔄 Regenerate & Save"}
              </button>
            </>
          ) : (
            <>
              <p className="ai-hint">Generate structured notes from this document. Results are saved to the database so you can retrieve them any time.</p>
              <button className="ai-btn ai-btn--primary" onClick={generateNotes} disabled={loading}>
                {loading ? "Generating…" : "📝 Generate & Save Notes"}
              </button>
            </>
          )}
        </div>
      )}

      {}
      {tab === "video" && (
        <div className="ai-section">
          {videoNotes ? (
            <>
              {videoNotes.storedAt && (
                <div className="ai-stored-badge">
                  ✅ Stored in database · {new Date(videoNotes.storedAt).toLocaleDateString()}
                </div>
              )}

              {videoNotes.summary && (
                <div className="ai-notes-block">
                  <h4 className="ai-notes-heading">📄 Summary</h4>
                  <p className="ai-notes-text">{videoNotes.summary}</p>
                </div>
              )}

              {(videoNotes.timestampNotes || []).length > 0 && (
                <div className="ai-notes-block">
                  <h4 className="ai-notes-heading">🕐 Timestamp Notes</h4>
                  <div className="ai-timestamps">
                    {videoNotes.timestampNotes.map((t, i) => (
                      <div key={i} className="ai-timestamp-row">
                        <span className="ai-timestamp-time">{t.time}</span>
                        <span className="ai-timestamp-note">{t.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {videoNotes.transcription && (
                <div className="ai-notes-block">
                  <button
                    className="ai-toggle-btn"
                    onClick={() => setShowFullTranscript((v) => !v)}
                  >
                    {showFullTranscript ? "▲ Hide Transcript" : "▼ Show Full Transcript"}
                  </button>
                  {showFullTranscript && (
                    <div className="ai-transcript">{videoNotes.transcription}</div>
                  )}
                </div>
              )}

              <button className="ai-btn ai-btn--secondary" onClick={processVideo} disabled={videoProcessing}>
                {videoProcessing ? "Processing…" : "🔄 Re-process & Save"}
              </button>
            </>
          ) : (
            <>
              <div className="ai-video-info">
                <p className="ai-hint">
                  <strong>Video to Notes pipeline:</strong><br />
                  1. Extracts audio using ffmpeg<br />
                  2. Sends audio to Gemini AI<br />
                  3. Transcribes with timestamps<br />
                  4. Generates summary + notes<br />
                  5. Saves everything to the database
                </p>
                <p className="ai-hint ai-hint--warn">
                  ⚠️ Requires <code>ffmpeg</code> installed on the server.<br />
                  Max file size: ~20 min video (audio ≤ 20MB).
                </p>
              </div>
              <button className="ai-btn ai-btn--primary" onClick={processVideo} disabled={videoProcessing}>
                {videoProcessing ? (
                  <span className="ai-processing">
                    <span className="ai-spinner" />
                    Processing video… (this may take a minute)
                  </span>
                ) : (
                  "🎬 Process Video & Generate Notes"
                )}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
