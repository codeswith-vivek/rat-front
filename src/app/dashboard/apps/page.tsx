'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Plus, Package, Globe, Download, Trash2, Settings,
  Loader2, RefreshCw, ExternalLink
} from 'lucide-react';

interface AppConfig {
  _id: string;
  appName: string;
  packageName: string;
  websiteUrl: string;
  appVersion: string;
  buildStatus: string;
  features: Record<string, boolean>;
  downloadCount: number;
  createdAt: string;
}

type BuildArtifact = 'bundle' | 'apk' | 'both';

export default function AppsPage() {
  const { token } = useAuth();
  const [apps, setApps] = useState<AppConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPromptId, setDownloadPromptId] = useState<string | null>(null);
  const [buildPromptId, setBuildPromptId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let active = true;

    const loadApps = async () => {
      try {
        const res = await api.getApps(token);
        if (!active) return;
        setApps(res.data.apps);
      } catch {
        // ignore
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadApps();

    return () => {
      active = false;
    };
  }, [token]);

  const handleDelete = async (id: string) => {
    if (!token || !confirm('Delete this app?')) return;
    try {
      await api.deleteApp(token, id);
      setApps(currentApps => currentApps.filter(app => app._id !== id));
    } catch { /* ignore */ }
  };

  const handleBuild = async (id: string, artifact: BuildArtifact) => {
    if (!token) return;
    setBuildPromptId(null);
    try {
      await api.buildApk(token, id, artifact);
      const res = await api.getApps(token);
      setApps(res.data.apps);
    } catch { /* ignore */ }
  };

  const handleDownload = async (id: string, artifact: BuildArtifact) => {
    if (!token) return;
    setDownloadPromptId(null);
    setDownloadingId(id);
    try {
      await api.downloadBuild(token, id, artifact);
    } catch { /* ignore */ }
    setDownloadingId(null);
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-500/10 text-yellow-500',
      building: 'bg-blue-500/10 text-blue-500',
      completed: 'bg-green-500/10 text-green-500',
      failed: 'bg-red-500/10 text-red-500',
    };
    return (
      <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${styles[status] || styles.pending}`}>
        {status === 'building' && <Loader2 className="w-3 h-3 inline mr-1 animate-spin" />}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const enabledCount = (features: Record<string, boolean>) =>
    Object.values(features || {}).filter(Boolean).length;

  if (loading) {
    return (
      <div className="space-y-4">
        {[1,2,3].map(i => <div key={i} className="glass-card p-6 h-24 shimmer" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">App Builds</h2>
          <p className="text-sm text-muted">{apps.length} app{apps.length !== 1 ? 's' : ''} configured</p>
        </div>
        <Link
          href="/dashboard/apps/new"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          New App
        </Link>
      </div>

      {/* App list */}
      {apps.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Package className="w-12 h-12 text-muted mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No apps yet</h3>
          <p className="text-muted mb-6">Create your first secure WebView bundle with consent-based device management.</p>
          <Link
            href="/dashboard/apps/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Create App
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {apps.map((app) => (
            <div key={app._id} className="glass-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Icon & Info */}
                <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center shrink-0">
                  <Globe className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold truncate">{app.appName}</h3>
                    {statusBadge(app.buildStatus)}
                  </div>
                  <p className="text-sm text-muted truncate">{app.packageName}</p>
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" />
                      {app.websiteUrl}
                    </span>
                    <span>{enabledCount(app.features)} features</span>
                    <span>v{app.appVersion}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setBuildPromptId(app._id)}
                    disabled={app.buildStatus === 'building'}
                    className="p-2.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50 cursor-pointer"
                    title="Build bundle"
                  >
                    <RefreshCw className={`w-4 h-4 ${app.buildStatus === 'building' ? 'animate-spin' : ''}`} />
                  </button>
                  {app.buildStatus === 'completed' && (
                    <button
                      onClick={() => setDownloadPromptId(app._id)}
                      disabled={downloadingId === app._id}
                      className="p-2.5 rounded-xl bg-success/10 text-success hover:bg-success/20 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Download"
                    >
                      {downloadingId === app._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    </button>
                  )}
                  <Link
                    href={`/dashboard/apps/${app._id}`}
                    className="p-2.5 rounded-xl bg-surface-hover text-muted hover:text-foreground transition-colors"
                    title="Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => handleDelete(app._id)}
                    className="p-2.5 rounded-xl bg-danger/10 text-danger hover:bg-danger/20 transition-colors cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {buildPromptId && (
        <ArtifactPrompt
          title="Build App"
          description="Choose what the backend should create."
          primaryLabel="Build"
          busy={false}
          onSelect={(artifact) => handleBuild(buildPromptId, artifact)}
          onCancel={() => setBuildPromptId(null)}
        />
      )}

      {downloadPromptId && (
        <ArtifactPrompt
          title="Download Build"
          description="Choose what you want to download."
          primaryLabel="Download"
          busy={downloadingId === downloadPromptId}
          onSelect={(artifact) => handleDownload(downloadPromptId, artifact)}
          onCancel={() => setDownloadPromptId(null)}
        />
      )}
    </div>
  );
}

function ArtifactPrompt({
  title,
  description,
  primaryLabel,
  busy,
  onSelect,
  onCancel,
}: {
  title: string;
  description: string;
  primaryLabel: string;
  busy: boolean;
  onSelect: (artifact: BuildArtifact) => void;
  onCancel: () => void;
}) {
  const options: Array<{ artifact: BuildArtifact; label: string }> = [
    { artifact: 'bundle', label: 'Bundle ZIP' },
    { artifact: 'apk', label: 'Only APK' },
    { artifact: 'both', label: 'Both Bundle and APK' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-xl">
        <h3 className="font-semibold mb-1">{title}</h3>
        <p className="text-sm text-muted mb-4">{description}</p>
        <div className="space-y-2">
          {options.map((option) => (
            <button
              key={option.artifact}
              onClick={() => onSelect(option.artifact)}
              disabled={busy}
              className="w-full px-4 py-3 rounded-xl bg-success text-white font-medium flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {primaryLabel} {option.label}
            </button>
          ))}
        </div>
        <button
          onClick={onCancel}
          className="mt-4 w-full px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface-hover cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
