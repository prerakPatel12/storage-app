import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import DirectoryHeader from "./components/DirectoryHeader";
import CreateDirectoryModal from "./components/CreateDirectoryModal";
import RenameModal from "./components/RenameModal";
import DirectoryList from "./components/DirectoryList";
import ShareModal from "./components/ShareModal";
import DragDropUpload from "./components/DragDropUpload";
import FilePasswordModal from "./components/FilePasswordModal";
import FileAccessModal from "./components/FileAccessModal";
import AIPanel from "./components/AIPanel";
import "./DirectoryView.css";

function DirectoryView() {
  const BASE_URL = "http://localhost:4000";
  const { dirId } = useParams();
  const navigate = useNavigate();

  const [directoryName, setDirectoryName] = useState("My Drive");
  const [directoriesList, setDirectoriesList] = useState([]);
  const [filesList, setFilesList] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");

  
  const [showCreateDirModal, setShowCreateDirModal] = useState(false);
  const [newDirname, setNewDirname] = useState("New Folder");
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameType, setRenameType] = useState(null);
  const [renameId, setRenameId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [shareTarget, setShareTarget] = useState(null);

  const [passwordTarget, setPasswordTarget] = useState(null);
  const [fileAccessTarget, setFileAccessTarget] = useState(null);

  
  const [aiTarget, setAiTarget] = useState(null); 

  
  const [showDragDrop, setShowDragDrop] = useState(false);

  
  const fileInputRef = useRef(null);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [uploadXhrMap, setUploadXhrMap] = useState({});
  const [progressMap, setProgressMap] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  
  const [activeContextMenu, setActiveContextMenu] = useState(null);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });

  async function handleFetchErrors(response) {
    if (!response.ok) {
      let errMsg = `Request failed with status ${response.status}`;
      try {
        const data = await response.json();
        if (data.error) errMsg = data.error;
      } catch (_) {}
      throw new Error(errMsg);
    }
    return response;
  }

  async function getDirectoryItems() {
    setErrorMessage("");
    try {
      const response = await fetch(`${BASE_URL}/directory/${dirId || ""}`, {
        credentials: "include",
      });
      if (response.status === 401) { navigate("/login"); return; }
      await handleFetchErrors(response);
      const data = await response.json();
      setDirectoryName(dirId ? data.name : "My Drive");
      setDirectoriesList([...data.directories].reverse());
      setFilesList([...data.files].reverse());
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  useEffect(() => {
    getDirectoryItems();
    setActiveContextMenu(null);
  }, [dirId]);

  function getFileIcon(filename) {
    const ext = filename.split(".").pop().toLowerCase();
    switch (ext) {
      case "pdf": return "pdf";
      case "png": case "jpg": case "jpeg": case "gif": return "image";
      case "mp4": case "mov": case "avi": return "video";
      case "zip": case "rar": case "tar": case "gz": return "archive";
      case "js": case "jsx": case "ts": case "tsx":
      case "html": case "css": case "py": case "java": return "code";
      default: return "alt";
    }
  }

  async function handleRowClick(type, id) {
    if (type === "directory") {
      navigate(`/directory/${id}`);
      return;
    }
    try {
      const res = await fetch(`${BASE_URL}/file/${id}/meta`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.isPasswordProtected) {
          setFileAccessTarget({ id, name: data.name });
          return;
        }
      }
    } catch (_) {}
    window.location.href = `${BASE_URL}/file/${id}`;
  }

  function handleFileSelect(e) {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length === 0) return;
    const newItems = selectedFiles.map((file) => ({
      file, name: file.name,
      id: `temp-${Date.now()}-${Math.random()}`,
      isUploading: false,
    }));
    setFilesList((prev) => [...newItems, ...prev]);
    newItems.forEach((item) => setProgressMap((prev) => ({ ...prev, [item.id]: 0 })));
    setUploadQueue((prev) => [...prev, ...newItems]);
    e.target.value = "";
    if (!isUploading) {
      setIsUploading(true);
      processUploadQueue([...uploadQueue, ...newItems.reverse()]);
    }
  }

  function processUploadQueue(queue) {
    if (queue.length === 0) {
      setIsUploading(false);
      setUploadQueue([]);
      setTimeout(() => getDirectoryItems(), 1000);
      return;
    }
    const [currentItem, ...restQueue] = queue;
    setFilesList((prev) => prev.map((f) => f.id === currentItem.id ? { ...f, isUploading: true } : f));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BASE_URL}/file/upload/${dirId || ""}`, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader("filename", encodeURIComponent(currentItem.name));
    xhr.upload.addEventListener("progress", (evt) => {
      if (evt.lengthComputable) {
        setProgressMap((prev) => ({ ...prev, [currentItem.id]: (evt.loaded / evt.total) * 100 }));
      }
    });
    xhr.addEventListener("load", () => processUploadQueue(restQueue));
    setUploadXhrMap((prev) => ({ ...prev, [currentItem.id]: xhr }));
    xhr.send(currentItem.file);
  }

  function handleCancelUpload(tempId) {
    const xhr = uploadXhrMap[tempId];
    if (xhr) xhr.abort();
    setUploadQueue((prev) => prev.filter((item) => item.id !== tempId));
    setFilesList((prev) => prev.filter((f) => f.id !== tempId));
    setProgressMap((prev) => { const { [tempId]: _, ...rest } = prev; return rest; });
    setUploadXhrMap((prev) => { const copy = { ...prev }; delete copy[tempId]; return copy; });
  }

  async function handleDeleteFile(id) {
    setErrorMessage("");
    try {
      await handleFetchErrors(await fetch(`${BASE_URL}/file/${id}`, { method: "DELETE", credentials: "include" }));
      getDirectoryItems();
    } catch (error) { setErrorMessage(error.message); }
  }

  async function handleDeleteDirectory(id) {
    setErrorMessage("");
    try {
      await handleFetchErrors(await fetch(`${BASE_URL}/directory/${id}`, { method: "DELETE", credentials: "include" }));
      getDirectoryItems();
    } catch (error) { setErrorMessage(error.message); }
  }

  async function handleCreateDirectory(e) {
    e.preventDefault();
    setErrorMessage("");
    try {
      await handleFetchErrors(await fetch(`${BASE_URL}/directory/${dirId || ""}`, {
        method: "POST", headers: { dirname: newDirname }, credentials: "include",
      }));
      setNewDirname("New Folder");
      setShowCreateDirModal(false);
      getDirectoryItems();
    } catch (error) { setErrorMessage(error.message); }
  }

  function openRenameModal(type, id, currentName) {
    setRenameType(type); setRenameId(id); setRenameValue(currentName); setShowRenameModal(true);
  }

  async function handleRenameSubmit(e) {
    e.preventDefault();
    setErrorMessage("");
    try {
      const url = renameType === "file" ? `${BASE_URL}/file/${renameId}` : `${BASE_URL}/directory/${renameId}`;
      await handleFetchErrors(await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(renameType === "file" ? { newFilename: renameValue } : { newDirName: renameValue }),
        credentials: "include",
      }));
      setShowRenameModal(false); setRenameValue(""); setRenameType(null); setRenameId(null);
      getDirectoryItems();
    } catch (error) { setErrorMessage(error.message); }
  }

  function openShareModal(id, type) { setActiveContextMenu(null); setShareTarget({ id, type }); }
  function openPasswordModal(id, name) { setActiveContextMenu(null); setPasswordTarget({ id, name }); }
  function openAIPanel(id, name) { setActiveContextMenu(null); setAiTarget({ id, name }); }

  function handleContextMenu(e, id) {
    e.stopPropagation(); e.preventDefault();
    if (activeContextMenu === id) { setActiveContextMenu(null); return; }
    setActiveContextMenu(id);
    setContextMenuPos({ x: e.clientX - 110, y: e.clientY });
  }

  useEffect(() => {
    function handleDocumentClick() { setActiveContextMenu(null); }
    document.addEventListener("click", handleDocumentClick);
    return () => document.removeEventListener("click", handleDocumentClick);
  }, []);

  const combinedItems = [
    ...directoriesList.map((d) => ({ ...d, isDirectory: true })),
    ...filesList.map((f) => ({ ...f, isDirectory: false })),
  ];

  return (
    <div className="directory-view">
      {errorMessage && errorMessage !== "Directory not found or you do not have access to it!" && (
        <div className="error-message">{errorMessage}</div>
      )}

      {}
      <div className="dv-nav-bar">
        <Link to="/dashboard" className="dv-nav-link">📊 Dashboard</Link>
        <Link to="/drive" className="dv-nav-link">☁️ Google Drive</Link>
        <button className="dv-nav-link dv-nav-btn" onClick={() => setShowDragDrop((v) => !v)}>
          {showDragDrop ? "✕ Close Upload" : "⬆️ Drag & Drop Upload"}
        </button>
      </div>

      {}
      {showDragDrop && (
        <div className="dv-dnd-panel">
          <DragDropUpload
            dirId={dirId}
            onUploadComplete={() => { setTimeout(getDirectoryItems, 800); }}
          />
        </div>
      )}

      <DirectoryHeader
        directoryName={directoryName}
        onCreateFolderClick={() => setShowCreateDirModal(true)}
        onUploadFilesClick={() => fileInputRef.current.click()}
        fileInputRef={fileInputRef}
        handleFileSelect={handleFileSelect}
        disabled={errorMessage === "Directory not found or you do not have access to it!"}
      />

      {showCreateDirModal && (
        <CreateDirectoryModal
          newDirname={newDirname} setNewDirname={setNewDirname}
          onClose={() => setShowCreateDirModal(false)}
          onCreateDirectory={handleCreateDirectory}
        />
      )}

      {showRenameModal && (
        <RenameModal
          renameType={renameType} renameValue={renameValue}
          setRenameValue={setRenameValue}
          onClose={() => setShowRenameModal(false)}
          onRenameSubmit={handleRenameSubmit}
        />
      )}

      {shareTarget && (
        <ShareModal
          resourceId={shareTarget.id} resourceType={shareTarget.type}
          onClose={() => setShareTarget(null)}
        />
      )}

      {passwordTarget && (
        <FilePasswordModal
          fileId={passwordTarget.id} fileName={passwordTarget.name}
          onClose={() => setPasswordTarget(null)}
        />
      )}

      {fileAccessTarget && (
        <FileAccessModal
          fileId={fileAccessTarget.id}
          fileName={fileAccessTarget.name}
          baseUrl={BASE_URL}
          onClose={() => setFileAccessTarget(null)}
        />
      )}

      {}
      {aiTarget && (
        <div className="dv-ai-overlay">
          <div className="dv-ai-sidebar">
            <button className="dv-ai-close" onClick={() => setAiTarget(null)}>✕ Close</button>
            <AIPanel fileId={aiTarget.id} fileName={aiTarget.name} />
          </div>
        </div>
      )}

      {combinedItems.length === 0 ? (
        errorMessage === "Directory not found or you do not have access to it!" ? (
          <p className="no-data-message">Directory not found or you do not have access to it!</p>
        ) : (
          <p className="no-data-message">This folder is empty. Upload files or create a folder to see some data.</p>
        )
      ) : (
        <DirectoryList
          items={combinedItems}
          handleRowClick={handleRowClick}
          activeContextMenu={activeContextMenu}
          contextMenuPos={contextMenuPos}
          handleContextMenu={handleContextMenu}
          getFileIcon={getFileIcon}
          isUploading={isUploading}
          progressMap={progressMap}
          handleCancelUpload={handleCancelUpload}
          handleDeleteFile={handleDeleteFile}
          handleDeleteDirectory={handleDeleteDirectory}
          openRenameModal={openRenameModal}
          openShareModal={openShareModal}
          openPasswordModal={openPasswordModal}
          openAIPanel={openAIPanel}
          BASE_URL={BASE_URL}
        />
      )}
    </div>
  );
}

export default DirectoryView;
