function ContextMenu({
  item,
  contextMenuPos,
  isUploadingItem,
  handleCancelUpload,
  handleDeleteFile,
  handleDeleteDirectory,
  openRenameModal,
  openShareModal,
  openPasswordModal,
  openAIPanel,
  BASE_URL,
}) {
  if (item.isDirectory) {
    return (
      <div className="context-menu" style={{ top: contextMenuPos.y, left: contextMenuPos.x }}>
        <div className="context-menu-item" onClick={() => openRenameModal("directory", item.id, item.name)}>
          ✏️ Rename
        </div>
        <div className="context-menu-item" onClick={() => handleDeleteDirectory(item.id)}>
          🗑️ Delete
        </div>
        <div className="context-menu-item" onClick={() => openShareModal(item.id, "directory")}>
          🔗 Share
        </div>
      </div>
    );
  } else {
    if (isUploadingItem && item.isUploading) {
      return (
        <div className="context-menu" style={{ top: contextMenuPos.y, left: contextMenuPos.x }}>
          <div className="context-menu-item" onClick={() => handleCancelUpload(item.id)}>
            ✕ Cancel Upload
          </div>
        </div>
      );
    }

    return (
      <div className="context-menu" style={{ top: contextMenuPos.y, left: contextMenuPos.x }}>
        <div
          className="context-menu-item"
          onClick={() => (window.location.href = `${BASE_URL}/file/${item.id}?action=download`)}
        >
          ⬇️ Download
        </div>
        <div className="context-menu-item" onClick={() => openRenameModal("file", item.id, item.name)}>
          ✏️ Rename
        </div>
        <div className="context-menu-item" onClick={() => handleDeleteFile(item.id)}>
          🗑️ Delete
        </div>
        <div className="context-menu-item" onClick={() => openShareModal(item.id, "file")}>
          🔗 Share
        </div>
        <div className="context-menu-item" onClick={() => openPasswordModal && openPasswordModal(item.id, item.name)}>
          🔒 Set Password
        </div>
        <div className="context-menu-item" onClick={() => openAIPanel && openAIPanel(item.id, item.name)}>
          🤖 AI Assistant
        </div>
      </div>
    );
  }
}

export default ContextMenu;
