import {
  createOAuthClient,
  getAuthUrl,
  exchangeCodeForTokens,
  getDriveFiles,
  downloadDriveFile,
} from "../services/googleDriveService.js";

export const startDriveAuth = (req, res) => {
  const oauthClient = createOAuthClient();
  const url = getAuthUrl(oauthClient);
  res.json({ url });
};

export const handleDriveCallback = async (req, res, next) => {
  try {
    const { code } = req.query;
    if (!code) {
      return res.status(400).json({ error: "Missing authorization code" });
    }

    const tokens = await exchangeCodeForTokens(code);

    
    res.cookie("drive_token", tokens.access_token, {
      httpOnly: true,
      signed: true,
      maxAge: 60 * 1000 * 60, 
    });

    
    if (tokens.refresh_token) {
      res.cookie("drive_refresh_token", tokens.refresh_token, {
        httpOnly: true,
        signed: true,
        maxAge: 60 * 1000 * 60 * 24 * 30, 
      });
    }

    
    res.redirect(`${process.env.CLIENT_URL || "http://localhost:5173"}/drive`);
  } catch (err) {
    next(err);
  }
};

export const checkDriveConnection = (req, res) => {
  const accessToken = req.signedCookies.drive_token;
  res.json({ connected: Boolean(accessToken) });
};

export const disconnectDrive = (req, res) => {
  res.clearCookie("drive_token");
  res.clearCookie("drive_refresh_token");
  res.json({ message: "Google Drive disconnected" });
};

export const listDriveFiles = async (req, res, next) => {
  try {
    const accessToken = req.signedCookies.drive_token;
    if (!accessToken) {
      return res.status(401).json({ error: "Google Drive not connected" });
    }

    const { type } = req.query;
    let mimeFilter = null;

    if (type === "images") {
      mimeFilter = "image/";
    } else if (type === "code") {
      mimeFilter = "text/";
    }

    const files = await getDriveFiles(accessToken, mimeFilter);
    res.json({ files });
  } catch (err) {
    if (err.code === 401 || (err.response && err.response.status === 401)) {
      res.clearCookie("drive_token");
      return res.status(401).json({ error: "Drive token expired. Please reconnect." });
    }
    next(err);
  }
};

export const downloadFile = async (req, res, next) => {
  try {
    const accessToken = req.signedCookies.drive_token;
    if (!accessToken) {
      return res.status(401).json({ error: "Google Drive not connected" });
    }

    const { fileId } = req.params;
    const { stream, name, mimeType } = await downloadDriveFile(accessToken, fileId);

    res.setHeader("Content-Type", mimeType || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(name)}"`
    );

    stream.pipe(res);
  } catch (err) {
    next(err);
  }
};
