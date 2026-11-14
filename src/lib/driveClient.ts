export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export class DriveAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export class DrivePermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DrivePermissionError';
  }
}

async function handleDriveResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    throw new DriveAuthError('Google Drive session expired. Please sign in again.');
  }
  if (!res.ok) {
    let detail = res.statusText;
    let reason = '';
    try {
      const errBody = await res.json();
      detail = errBody?.error?.message || detail;
      reason = errBody?.error?.errors?.[0]?.reason || errBody?.error?.status || '';
    } catch {
      // ignore parse failure
    }
    if (res.status === 403) {
      if (
        reason === 'accessNotConfigured' ||
        detail.toLowerCase().includes('drive api has not been used') ||
        detail.toLowerCase().includes('is disabled')
      ) {
        throw new DrivePermissionError(
          'Google Drive API is not enabled on project gen-lang-client-0426713974. Enable drive.googleapis.com in APIs & Services → Enabled APIs & services.'
        );
      }
      throw new DrivePermissionError(
        `Google Drive 403 (${reason || 'insufficientPermissions'}): ${detail}. Verify the Drive scopes on the OAuth consent screen for gen-lang-client-0426713974 and sign in again.`
      );
    }
    throw new Error(`Google Drive API error (${res.status}): ${detail}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export async function listDriveFiles(
  accessToken: string,
  options?: { query?: string; onlyJsonSpecs?: boolean }
): Promise<DriveFileItem[]> {
  const conditions: string[] = ['trashed = false'];
  if (options?.onlyJsonSpecs) {
    conditions.push("(mimeType = 'application/json' or name contains '.json')");
  }
  if (options?.query && options.query.trim()) {
    const escaped = options.query.trim().replace(/'/g, "\\'");
    conditions.push(`name contains '${escaped}'`);
  }

  const params = new URLSearchParams({
    q: conditions.join(' and '),
    pageSize: '25',
    orderBy: 'modifiedTime desc',
    fields: 'files(id, name, mimeType, modifiedTime, size, webViewLink)',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await handleDriveResponse<{ files?: DriveFileItem[] }>(res);
  return data.files ?? [];
}

export async function downloadDriveFileJson<T = unknown>(
  accessToken: string,
  fileId: string
): Promise<T> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return handleDriveResponse<T>(res);
}

export async function createDriveJsonFile(
  accessToken: string,
  fileName: string,
  content: unknown
): Promise<DriveFileItem> {
  const metadata = {
    name: fileName.endsWith('.json') ? fileName : `${fileName}.json`,
    mimeType: 'application/json',
  };
  const bodyString = JSON.stringify(content, null, 2);

  const boundary = `sha256_horizon_${Date.now()}`;
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${bodyString}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  return handleDriveResponse<DriveFileItem>(res);
}

export async function updateDriveJsonFile(
  accessToken: string,
  fileId: string,
  content: unknown
): Promise<DriveFileItem> {
  const bodyString = JSON.stringify(content, null, 2);
  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: bodyString,
    }
  );

  return handleDriveResponse<DriveFileItem>(res);
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  await handleDriveResponse<void>(res);
}
