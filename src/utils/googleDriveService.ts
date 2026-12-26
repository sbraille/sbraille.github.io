/**
 * Google Drive integration for SBraille Cloud Library.
 * Uses the minimal `https://www.googleapis.com/auth/drive.file` scope so SBraille
 * can only access the dedicated `SBraille` folder and files created by SBraille.
 * Access tokens are kept strictly in memory by src/firebase.ts (never persisted in browser storage).
 */

export const SBRAILLE_DRIVE_FOLDER_NAME = 'SBraille';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export interface DriveFolderInfo {
  folderId: string;
  folderName: string;
  webViewLink?: string;
}

export interface DriveFileRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
  webViewLink?: string;
}

export class DriveAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DriveAuthError';
  }
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function handleDriveResponse(res: Response, fallbackMsg: string): Promise<Response> {
  if (res.ok) return res;
  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthError(
      'Google Drive permission expired or was not granted. Please click "Connect Google Drive" to sign in again.'
    );
  }
  let detail = '';
  try {
    const body = await res.json();
    detail = body?.error?.message ? `: ${body.error.message}` : '';
  } catch {
    // Ignore parse error
  }
  throw new Error(`${fallbackMsg}${detail}`);
}

/**
 * Finds the user's existing `SBraille` folder in Google Drive, or creates it immediately if missing.
 */
export async function ensureSBrailleDriveFolder(
  accessToken: string
): Promise<DriveFolderInfo> {
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${escapeDriveQueryValue(
    SBRAILLE_DRIVE_FOLDER_NAME
  )}' and trashed = false`;
  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,webViewLink)&pageSize=10&spaces=drive`;

  const searchRes = await handleDriveResponse(
    await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    'Could not check your Google Drive for the SBraille folder'
  );
  const searchData = (await searchRes.json()) as {
    files?: Array<{ id: string; name: string; webViewLink?: string }>;
  };

  if (searchData.files && searchData.files.length > 0) {
    const existing = searchData.files[0];
    return {
      folderId: existing.id,
      folderName: existing.name || SBRAILLE_DRIVE_FOLDER_NAME,
      webViewLink: existing.webViewLink,
    };
  }

  // Create the dedicated SBraille folder in the user's Drive root
  const createRes = await handleDriveResponse(
    await fetch(`${DRIVE_API_BASE}/files?fields=id,name,webViewLink`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: SBRAILLE_DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        description: 'Dedicated SBraille Cloud Library folder for your Braille books and documents.',
      }),
    }),
    'Could not create the SBraille folder in your Google Drive'
  );

  const created = (await createRes.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
  };
  return {
    folderId: created.id,
    folderName: created.name || SBRAILLE_DRIVE_FOLDER_NAME,
    webViewLink: created.webViewLink,
  };
}

/**
 * Lists files stored inside the user's `SBraille` Google Drive folder.
 */
export async function listSBrailleDriveFiles(
  accessToken: string,
  folderId: string
): Promise<DriveFileRecord[]> {
  const q = `'${escapeDriveQueryValue(folderId)}' in parents and trashed = false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)&orderBy=modifiedTime%20desc&pageSize=100`;

  const res = await handleDriveResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    'Could not load files from your Google Drive SBraille folder'
  );
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    }>;
  };
  return (data.files || []).map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType || 'application/octet-stream',
    size: Number(f.size || 0),
    modifiedTime: f.modifiedTime || new Date().toISOString(),
    webViewLink: f.webViewLink,
  }));
}

/**
 * Saves or updates a document inside the user's `SBraille` Google Drive folder.
 */
export async function saveDocumentToDriveFolder(
  accessToken: string,
  folderId: string,
  filename: string,
  content: string,
  mimeType = 'application/json',
  existingFileId?: string
): Promise<DriveFileRecord> {
  if (existingFileId) {
    const updateUrl = `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(
      existingFileId
    )}?uploadType=media&fields=id,name,mimeType,size,modifiedTime,webViewLink`;
    const res = await handleDriveResponse(
      await fetch(updateUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': mimeType,
        },
        body: content,
      }),
      'Could not update file in your Google Drive SBraille folder'
    );
    const updated = (await res.json()) as {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    };
    return {
      id: updated.id,
      name: updated.name,
      mimeType: updated.mimeType || mimeType,
      size: Number(updated.size || content.length),
      modifiedTime: updated.modifiedTime || new Date().toISOString(),
      webViewLink: updated.webViewLink,
    };
  }

  const boundary = `sbraille_drive_${Date.now().toString(36)}`;
  const metadata = JSON.stringify({
    name: filename,
    mimeType,
    parents: [folderId],
  });
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const res = await handleDriveResponse(
    await fetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    ),
    'Could not save file to your Google Drive SBraille folder'
  );
  const created = (await res.json()) as {
    id: string;
    name: string;
    mimeType: string;
    size?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };
  return {
    id: created.id,
    name: created.name,
    mimeType: created.mimeType || mimeType,
    size: Number(created.size || content.length),
    modifiedTime: created.modifiedTime || new Date().toISOString(),
    webViewLink: created.webViewLink,
  };
}

/**
 * Downloads a text/JSON/BRF file stored inside the user's Google Drive `SBraille` folder.
 */
export async function downloadDriveFileText(
  accessToken: string,
  fileId: string
): Promise<string> {
  const res = await handleDriveResponse(
    await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    'Could not download file from your Google Drive SBraille folder'
  );
  return await res.text();
}

/**
 * Deletes a file from the user's Google Drive `SBraille` folder.
 */
export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  await handleDriveResponse(
    await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    'Could not delete file from your Google Drive SBraille folder'
  );
}
