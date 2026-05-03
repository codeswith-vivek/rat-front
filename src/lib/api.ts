const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const WS_BASE = API_BASE.replace(/^http/i, 'ws').replace(/\/api$/, '');

interface FetchOptions extends RequestInit {
  token?: string;
}

async function fetchApi(endpoint: string, options: FetchOptions = {}) {
  const { token, ...fetchOpts } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...fetchOpts, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'API request failed');
  }
  return data;
}

export const api = {
  // Auth
  login: (username: string, password: string) =>
    fetchApi('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: () =>
    Promise.reject(new Error('Registration disabled. Use the hardcoded ADMIN_USERNAME and ADMIN_PASSWORD values in backend/.env.')),
  getProfile: (token: string) =>
    fetchApi('/auth/profile', { token }),
  updateProfile: (token: string, data: Record<string, string>) =>
    fetchApi('/auth/profile', { method: 'PUT', token, body: JSON.stringify(data) }),
  connectTelegram: (token: string, telegramChatId: string) =>
    fetchApi('/auth/telegram-connect', { method: 'POST', token, body: JSON.stringify({ telegramChatId }) }),

  // Dashboard
  getDashboardStats: (token: string) =>
    fetchApi('/dashboard/stats', { token }),
  getAuditLogs: (token: string, page = 1) =>
    fetchApi(`/dashboard/audit-logs?page=${page}`, { token }),

  // Apps
  getApps: (token: string, page = 1) =>
    fetchApi(`/apps?page=${page}`, { token }),
  getApp: (token: string, id: string) =>
    fetchApi(`/apps/${id}`, { token }),
  createApp: (token: string, data: Record<string, unknown>) =>
    fetchApi('/apps', { method: 'POST', token, body: JSON.stringify(data) }),
  updateApp: (token: string, id: string, data: Record<string, unknown>) =>
    fetchApi(`/apps/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),
  deleteApp: (token: string, id: string) =>
    fetchApi(`/apps/${id}`, { method: 'DELETE', token }),
  buildApk: (token: string, id: string, artifact: 'bundle' | 'apk' | 'both' = 'bundle') =>
    fetchApi(`/apps/${id}/build`, { method: 'POST', token, body: JSON.stringify({ artifact }) }),
  getBuildStatus: (token: string, id: string) =>
    fetchApi(`/apps/${id}/build-status`, { token }),

  // Devices
  getDevices: (token: string) =>
    fetchApi('/devices', { token }),
  getDevice: (token: string, id: string) =>
    fetchApi(`/devices/${id}`, { token }),
  sendCommand: (token: string, id: string, command: string, params?: Record<string, unknown>) =>
    fetchApi(`/devices/${id}/command`, { method: 'POST', token, body: JSON.stringify({ command, params }) }),
  removeDevice: (token: string, id: string) =>
    fetchApi(`/devices/${id}`, { method: 'DELETE', token }),

  // Upload
  uploadAsset: async (token: string, appId: string, type: 'icon' | 'splash', file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/apps/${appId}/upload/${type}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to upload asset');
    }
    return data;
  },

  downloadBuild: async (token: string, id: string, artifact: 'bundle' | 'apk' | 'both' = 'bundle') => {
    const res = await fetch(`${API_BASE}/apps/${id}/download?type=${artifact}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to download build artifact');
    }

    const blob = await res.blob();
    const contentDisposition = res.headers.get('content-disposition') || '';
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
    const fallbackName = artifact === 'apk'
      ? 'android-app-debug.apk'
      : artifact === 'both'
        ? 'android-build-artifacts.zip'
        : 'android-build-bundle.zip';
    const filename = filenameMatch?.[1] || fallbackName;
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
  },
  getAdminSocketUrl: (token: string, userId: string) =>
    `${WS_BASE}/ws?type=admin&id=${encodeURIComponent(userId)}&token=${encodeURIComponent(token)}`,
};
