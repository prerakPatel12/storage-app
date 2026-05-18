const BASE_URL = "http://localhost:4000";

export const connectGoogleDrive = async () => {
  const response = await fetch(`${BASE_URL}/drive/connect`, {
    credentials: "include",
  });
  const data = await response.json();
  if (data.url) {
    window.location.href = data.url;
  }
};

export const checkDriveStatus = async () => {
  const response = await fetch(`${BASE_URL}/drive/status`, {
    credentials: "include",
  });
  return response.json();
};

export const disconnectDrive = async () => {
  const response = await fetch(`${BASE_URL}/drive/disconnect`, {
    method: "POST",
    credentials: "include",
  });
  return response.json();
};

export const getDriveFiles = async (type = "") => {
  const url = `${BASE_URL}/drive/files${type ? `?type=${type}` : ""}`;
  const response = await fetch(url, { credentials: "include" });
  return response.json();
};

export const downloadDriveFile = (fileId) => {
  window.open(`${BASE_URL}/drive/download/${fileId}`, "_blank");
};
