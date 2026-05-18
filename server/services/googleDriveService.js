import { google } from "googleapis";

export function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_DRIVE_CLIENT_ID,
    process.env.GOOGLE_DRIVE_CLIENT_SECRET,
    process.env.GOOGLE_DRIVE_REDIRECT_URI || "http://localhost:4000/drive/callback"
  );
}

export function getAuthUrl(oauthClient) {
  return oauthClient.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/drive.readonly"],
    prompt: "consent",
  });
}

export async function exchangeCodeForTokens(code) {
  const oauthClient = createOAuthClient();
  const { tokens } = await oauthClient.getToken(code);
  return tokens;
}

export async function getDriveFiles(accessToken, mimeTypeFilter = null) {
  const oauthClient = createOAuthClient();
  oauthClient.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: "v3", auth: oauthClient });

  let query = "trashed = false";
  if (mimeTypeFilter) query += ` and mimeType contains '${mimeTypeFilter}'`;

  const response = await drive.files.list({
    q: query,
    fields: "files(id, name, mimeType, thumbnailLink, size, createdTime)",
    pageSize: 50,
    orderBy: "createdTime desc",
  });

  return response.data.files;
}

export async function downloadDriveFile(accessToken, fileId) {
  const oauthClient = createOAuthClient();
  oauthClient.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: "v3", auth: oauthClient });

  const meta = await drive.files.get({ fileId, fields: "name, mimeType" });
  const response = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "stream" }
  );

  return { stream: response.data, name: meta.data.name, mimeType: meta.data.mimeType };
}
