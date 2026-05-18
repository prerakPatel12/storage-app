import { useState, useRef, useCallback } from "react";
import "./DragDropUpload.css";

const BASE_URL = "http://localhost:4000";

export default function DragDropUpload({ dirId, onUploadComplete }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploads, setUploads] = useState([]); 
  const dragCounter = useRef(0);

  const updateUpload = (id, patch) =>
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));

  const uploadFile = useCallback(
    async (file) => {
      const id = crypto.randomUUID();
      setUploads((prev) => [
        ...prev,
        { id, name: file.name, progress: 0, status: "uploading", fileId: null },
      ]);

      return new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        const url = `${BASE_URL}/file/upload/${dirId || ""}`;

        xhr.open("POST", url, true);
        xhr.withCredentials = true;
        xhr.setRequestHeader("filename", encodeURIComponent(file.name));
        xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            updateUpload(id, { progress: pct });
          }
        };

        xhr.onload = () => {
          if (xhr.status === 201) {
            const data = JSON.parse(xhr.responseText);
            updateUpload(id, { status: "done", progress: 100, fileId: data.fileId });
            resolve({ success: true, fileId: data.fileId, name: file.name });
          } else {
            updateUpload(id, { status: "error" });
            resolve({ success: false, name: file.name });
          }
        };

        xhr.onerror = () => {
          updateUpload(id, { status: "error" });
          resolve({ success: false, name: file.name });
        };

        xhr.send(file);
      });
    },
    [dirId]
  );

  const handleFiles = useCallback(
    async (files) => {
      const results = await Promise.all([...files].map(uploadFile));
      const successful = results.filter((r) => r.success);
      if (successful.length > 0 && onUploadComplete) {
        onUploadComplete(successful);
      }
    },
    [uploadFile, onUploadComplete]
  );

  const onDragEnter = (e) => {
    e.preventDefault();
    dragCounter.current++;
    setIsDragging(true);
  };
  const onDragLeave = (e) => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) setIsDragging(false);
  };
  const onDragOver = (e) => e.preventDefault();
  const onDrop = (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const fileInputRef = useRef(null);

  const clearDone = () => setUploads((prev) => prev.filter((u) => u.status === "uploading"));

  return (
    <div className="dnd-wrapper">
      <div
        className={`dnd-zone ${isDragging ? "dnd-zone--active" : ""}`}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="dnd-icon">☁️</div>
        <p className="dnd-title">Drag & drop files here</p>
        <p className="dnd-sub">or click to browse</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {uploads.length > 0 && (
        <div className="dnd-queue">
          <div className="dnd-queue-header">
            <span>Uploads ({uploads.length})</span>
            <button className="dnd-clear-btn" onClick={clearDone}>Clear done</button>
          </div>
          {uploads.map((u) => (
            <div key={u.id} className={`dnd-item dnd-item--${u.status}`}>
              <span className="dnd-item-name">{u.name}</span>
              {u.status === "uploading" && (
                <div className="dnd-progress-bar">
                  <div className="dnd-progress-fill" style={{ width: `${u.progress}%` }} />
                </div>
              )}
              {u.status === "done" && <span className="dnd-badge dnd-badge--done">✓</span>}
              {u.status === "error" && <span className="dnd-badge dnd-badge--error">✗ Failed</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
