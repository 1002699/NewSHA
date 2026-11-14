import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Download,
  FolderOpen,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
  verifyGrantedDriveScopes,
} from '../lib/driveAuth';
import {
  createDriveJsonFile,
  deleteDriveFile,
  downloadDriveFileJson,
  DriveAuthError,
  DriveFileItem,
  DrivePermissionError,
  listDriveFiles,
  updateDriveJsonFile,
} from '../lib/driveClient';
import { AnalyzerConfig } from '../lib/sha256QuantumModel';

interface GoogleDriveWorkspaceProps {
  currentSpecPayload: {
    specification: string;
    timestamp: string;
    configuration: AnalyzerConfig;
    activeArchitecture: unknown;
    comparison: unknown;
    theorem21FirewallBound: unknown;
  };
  onApplyConfiguration: (config: AnalyzerConfig) => void;
}

type PendingAction =
  | { type: 'overwrite'; file: DriveFileItem }
  | { type: 'delete'; file: DriveFileItem }
  | null;

function isValidAnalyzerConfig(candidate: unknown): candidate is AnalyzerConfig {
  if (!candidate || typeof candidate !== 'object') return false;
  const c = candidate as Record<string, unknown>;
  return (
    (c.adder === 'cuccaro' || c.adder === 'draper') &&
    (c.synthesis === 'gidney4t' || c.synthesis === 'standard7t') &&
    (c.constantMode === 'precompiled' || c.constantMode === 'dynamic') &&
    (c.retention === 'minimal' || c.retention === 'retained') &&
    typeof c.horizonN === 'number' &&
    typeof c.deltaSGen === 'number' &&
    typeof c.activeRound === 'number'
  );
}

export const GoogleDriveWorkspace: React.FC<GoogleDriveWorkspaceProps> = ({
  currentSpecPayload,
  onApplyConfiguration,
}) => {
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<boolean>(false);
  const [onlyJsonSpecs, setOnlyJsonSpecs] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fileNameInput, setFileNameInput] = useState<string>(
    `sha256-horizon-unitary-N${currentSpecPayload.configuration.horizonN}-${currentSpecPayload.configuration.adder}.json`
  );

  const [statusMessage, setStatusMessage] = useState<{
    tone: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  useEffect(() => {
    setFileNameInput(
      `sha256-horizon-unitary-N${currentSpecPayload.configuration.horizonN}-${currentSpecPayload.configuration.adder}.json`
    );
  }, [
    currentSpecPayload.configuration.horizonN,
    currentSpecPayload.configuration.adder,
  ]);

  const fetchFiles = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride ?? (await getAccessToken());
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setLoadingFiles(true);
      setStatusMessage(null);
      try {
        const result = await listDriveFiles(token, {
          query: searchQuery,
          onlyJsonSpecs,
        });
        setFiles(result);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearCachedToken();
          setNeedsAuth(true);
        }
        setStatusMessage({
          tone: 'error',
          text:
            err instanceof DrivePermissionError || err instanceof Error
              ? err.message
              : 'Failed to list Google Drive files.',
        });
      } finally {
        setLoadingFiles(false);
      }
    },
    [searchQuery, onlyJsonSpecs]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        fetchFiles(token);
      },
      () => {
        setNeedsAuth(true);
        setFiles([]);
      }
    );
    return () => unsubscribe();
  }, [fetchFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setStatusMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        const grantedDriveScopes = await verifyGrantedDriveScopes(result.accessToken);
        if (grantedDriveScopes.length === 0) {
          setStatusMessage({
            tone: 'error',
            text: 'Signed in, but no Google Drive scopes were granted by the OAuth consent screen for gen-lang-client-0426713974. Verify Drive API & consent screen scopes in Google Cloud Console.',
          });
          return;
        }
        await fetchFiles(result.accessToken);
      }
    } catch (err) {
      setStatusMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Google sign-in failed.',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setFiles([]);
    setNeedsAuth(true);
    setStatusMessage(null);
  };

  const handleSaveNewToDrive = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    const cleanName = fileNameInput.trim() || 'sha256-horizon-unitary-spec.json';
    setBusyAction(true);
    setStatusMessage(null);
    try {
      const created = await createDriveJsonFile(token, cleanName, currentSpecPayload);
      setStatusMessage({
        tone: 'success',
        text: `Saved "${created.name}" to Google Drive.`,
      });
      await fetchFiles(token);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearCachedToken();
        setNeedsAuth(true);
      }
      setStatusMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Failed to save specification to Google Drive.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleLoadFromDrive = async (file: DriveFileItem) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction(true);
    setStatusMessage(null);
    try {
      const parsed = await downloadDriveFileJson<Record<string, unknown>>(token, file.id);
      const candidate = parsed?.configuration ?? parsed;
      if (!isValidAnalyzerConfig(candidate)) {
        throw new Error(
          `"${file.name}" does not contain a valid SHA-256 Horizon Unitary configuration.`
        );
      }
      onApplyConfiguration(candidate);
      setStatusMessage({
        tone: 'success',
        text: `Loaded circuit parameters from "${file.name}" (N=${candidate.horizonN}, ${candidate.adder}).`,
      });
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearCachedToken();
        setNeedsAuth(true);
      }
      setStatusMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Failed to load file from Google Drive.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    const token = await getAccessToken();
    if (!token) {
      setPendingAction(null);
      setNeedsAuth(true);
      return;
    }

    setBusyAction(true);
    setStatusMessage(null);
    try {
      if (pendingAction.type === 'overwrite') {
        const updated = await updateDriveJsonFile(
          token,
          pendingAction.file.id,
          currentSpecPayload
        );
        setStatusMessage({
          tone: 'success',
          text: `Updated "${updated.name}" in Google Drive with the current specification.`,
        });
      } else if (pendingAction.type === 'delete') {
        await deleteDriveFile(token, pendingAction.file.id);
        setStatusMessage({
          tone: 'success',
          text: `Deleted "${pendingAction.file.name}" from Google Drive.`,
        });
      }
      setPendingAction(null);
      await fetchFiles(token);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearCachedToken();
        setNeedsAuth(true);
      }
      setStatusMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Google Drive operation failed.',
      });
      setPendingAction(null);
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <section id="drive" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-mono tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Section 05 · Cloud Specification Repository
          </p>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
            Google Drive Specification Archive
          </h2>
        </div>

        {!needsAuth && user && (
          <div className="flex items-center gap-3 text-xs font-mono text-slate-600 dark:text-slate-300">
            <span className="truncate max-w-[220px]">
              {user.email || user.displayName || 'Connected Account'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        )}
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-xs font-mono ${
            statusMessage.tone === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : statusMessage.tone === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {needsAuth ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Connect Google Drive to Save &amp; Reload Unitary Specifications
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in with Google to archive your SHA-256 horizon unitary configurations and Theorem 2.1 complexity bounds as JSON specifications in Google Drive, or load previously saved runs back into the analyzer.
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-state" />
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
                <span style={{ display: 'none' }}>Sign in with Google</span>
              </div>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {/* Save & Search Toolbar */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="flex-1 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  aria-label="Specification filename for Google Drive"
                  className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleSaveNewToDrive}
                  disabled={busyAction}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Save to Drive
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-1">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') fetchFiles();
                  }}
                  placeholder="Search Drive filenames..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setOnlyJsonSpecs(true)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      onlyJsonSpecs
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    JSON Specs
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyJsonSpecs(false)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      !onlyJsonSpecs
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    All Files
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => fetchFiles()}
                  disabled={loadingFiles}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* File Table */}
          <div className="overflow-x-auto">
            {loadingFiles && files.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-slate-500 dark:text-slate-400">
                Loading files from Google Drive...
              </div>
            ) : files.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-slate-500 dark:text-slate-400">
                No matching files found in Google Drive. Use &ldquo;Save to Drive&rdquo; above to archive your current unitary specification.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4">Filename</th>
                    <th className="py-2.5 px-4">Modified</th>
                    <th className="py-2.5 px-4 text-right">Size</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs font-mono tabular-nums">
                  {files.map((file) => {
                    const isJson =
                      file.mimeType === 'application/json' ||
                      file.name.toLowerCase().endsWith('.json');
                    const sizeKb = file.size
                      ? `${(Number(file.size) / 1024).toFixed(1)} KB`
                      : '—';
                    const modifiedLabel = file.modifiedTime
                      ? new Date(file.modifiedTime).toLocaleString()
                      : '—';

                    return (
                      <tr
                        key={file.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-sans font-medium text-slate-900 dark:text-slate-100">
                          <div className="flex items-center gap-2">
                            <FolderOpen
                              className="w-3.5 h-3.5 text-slate-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate max-w-[300px]">{file.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {modifiedLabel}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {sizeKb}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {isJson && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => handleLoadFromDrive(file)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                                >
                                  <Download className="w-3 h-3" aria-hidden="true" />
                                  Load
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() =>
                                    setPendingAction({ type: 'overwrite', file })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  Overwrite
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => setPendingAction({ type: 'delete', file })}
                              aria-label={`Delete ${file.name}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Mandatory Confirmation Dialog for Mutating/Destructive Drive Operations */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-5 space-y-4 shadow-lg">
            <h3
              id="drive-confirm-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              {pendingAction.type === 'delete'
                ? 'Delete File from Google Drive?'
                : 'Overwrite Existing Google Drive File?'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {pendingAction.type === 'delete'
                ? `Are you sure you want to permanently delete "${pendingAction.file.name}" from Google Drive? This action cannot be undone.`
                : `Are you sure you want to overwrite "${pendingAction.file.name}" in Google Drive with the current SHA-256 Horizon Unitary specification (N=${currentSpecPayload.configuration.horizonN}, ${currentSpecPayload.configuration.adder})?`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleConfirmPendingAction}
                className={`px-4 py-2 text-xs font-medium rounded text-white transition-colors cursor-pointer ${
                  pendingAction.type === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {busyAction
                  ? 'Processing...'
                  : pendingAction.type === 'delete'
                  ? 'Confirm Delete'
                  : 'Confirm Overwrite'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
