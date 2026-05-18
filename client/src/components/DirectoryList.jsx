import DirectoryItem from "./DirectoryItem";

function DirectoryList({
  items, handleRowClick, activeContextMenu, contextMenuPos,
  handleContextMenu, getFileIcon, isUploading, progressMap,
  handleCancelUpload, handleDeleteFile, handleDeleteDirectory,
  openRenameModal, openShareModal, openPasswordModal, openAIPanel, BASE_URL,
}) {
  return (
    <div className="directory-list">
      {items.map((item) => (
        <DirectoryItem
          key={item.id}
          item={item}
          handleRowClick={handleRowClick}
          activeContextMenu={activeContextMenu}
          contextMenuPos={contextMenuPos}
          handleContextMenu={handleContextMenu}
          getFileIcon={getFileIcon}
          isUploading={isUploading}
          uploadProgress={progressMap[item.id] || 0}
          handleCancelUpload={handleCancelUpload}
          handleDeleteFile={handleDeleteFile}
          handleDeleteDirectory={handleDeleteDirectory}
          openRenameModal={openRenameModal}
          openShareModal={openShareModal}
          openPasswordModal={openPasswordModal}
          openAIPanel={openAIPanel}
          BASE_URL={BASE_URL}
        />
      ))}
    </div>
  );
}

export default DirectoryList;
