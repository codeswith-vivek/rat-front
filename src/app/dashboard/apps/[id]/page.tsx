'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { FEATURE_DEFINITIONS } from '@/lib/features';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Rocket, Download, Loader2, Globe } from 'lucide-react';

interface AppData {
  _id: string;
  appName: string;
  packageName: string;
  websiteUrl: string;
  appVersion: string;
  appIcon?: string | null;
  splashScreen?: string | null;
  buildStatus: string;
  buildLog: string[];
  features: Record<string, boolean>;
  apiKey: string;
  apkSize?: number;
  createdAt: string;
}

type BuildArtifact = 'bundle' | 'apk' | 'both';

export default function AppDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { token } = useAuth();
  const router = useRouter();
  const [app, setApp] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showDownloadPrompt, setShowDownloadPrompt] = useState(false);
  const [showBuildPrompt, setShowBuildPrompt] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<'icon' | 'splash' | null>(null);
  const [msg, setMsg] = useState('');

  const fetchApp = async () => {
    if (!token) return;
    try {
      const res = await api.getApp(token, id);
      setApp(res.data);
    } catch {
      router.push('/dashboard/apps');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!token) return;

    let active = true;

    const loadApp = async () => {
      try {
        const res = await api.getApp(token, id);
        if (!active) return;
        setApp(res.data);
      } catch {
        if (active) {
          router.push('/dashboard/apps');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadApp();

    return () => {
      active = false;
    };
  }, [token, id, router]);

  const handleSave = async () => {
    if (!token || !app) return;
    setSaving(true);
    try {
      await api.updateApp(token, app._id, {
        appName: app.appName,
        packageName: app.packageName,
        websiteUrl: app.websiteUrl,
        appVersion: app.appVersion,
        features: app.features,
      });
      setMsg('Saved!');
      setTimeout(() => setMsg(''), 3000);
    } catch { setMsg('Save failed'); }
    setSaving(false);
  };

  const handleBuild = async (artifact: BuildArtifact) => {
    if (!token || !app) return;
    setShowBuildPrompt(false);
    try {
      await api.buildApk(token, app._id, artifact);
      await fetchApp();
    } catch { /* ignore */ }
  };

  const toggleFeature = (key: string) => {
    if (!app) return;
    setApp({ ...app, features: { ...app.features, [key]: !app.features[key] } });
  };

  const handleDownload = async (artifact: BuildArtifact) => {
    if (!token || !app) return;
    setShowDownloadPrompt(false);
    setDownloading(true);
    try {
      await api.downloadBuild(token, app._id, artifact);
    } catch {
      setMsg('Download failed');
      setTimeout(() => setMsg(''), 3000);
    } finally {
      setDownloading(false);
    }
  };

  const handleAssetUpload = async (type: 'icon' | 'splash', file: File | null) => {
    if (!token || !app || !file) return;
    setUploadingAsset(type);
    try {
      await api.uploadAsset(token, app._id, type, file);
      await fetchApp();
      setMsg(`${type === 'icon' ? 'Icon' : 'Splash'} uploaded`);
      setTimeout(() => setMsg(''), 3000);
    } catch {
      setMsg('Asset upload failed');
      setTimeout(() => setMsg(''), 3000);
    } finally {
      setUploadingAsset(null);
    }
  };

  if (loading || !app) {
    return <div className="glass-card p-8 shimmer h-64" />;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-xl hover:bg-surface-hover transition-colors cursor-pointer">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold">{app.appName}</h2>
          <p className="text-sm text-muted">{app.packageName}</p>
        </div>
        {msg && <span className="text-sm text-success font-medium">{msg}</span>}
      </div>

      {/* App details */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Globe className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Configuration</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">App Name</label>
            <input
              value={app.appName}
              onChange={e => setApp({ ...app, appName: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Version</label>
            <input
              value={app.appVersion}
              onChange={e => setApp({ ...app, appVersion: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Website URL</label>
          <input
            value={app.websiteUrl}
            onChange={e => setApp({ ...app, websiteUrl: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">API Key</label>
          <div className="px-4 py-3 rounded-xl bg-surface-hover border border-border font-mono text-xs text-muted break-all">
            {app.apiKey}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-sm font-medium mb-2">App Icon</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={(e) => handleAssetUpload('icon', e.target.files?.[0] || null)}
              className="block w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-primary"
            />
            <span className="mt-2 block text-xs text-muted">
              {uploadingAsset === 'icon' ? 'Uploading...' : app.appIcon ? 'Uploaded and exported under branding/.' : 'Optional asset.'}
            </span>
          </label>
          <label className="block">
            <span className="block text-sm font-medium mb-2">Splash Screen</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={(e) => handleAssetUpload('splash', e.target.files?.[0] || null)}
              className="block w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-primary"
            />
            <span className="mt-2 block text-xs text-muted">
              {uploadingAsset === 'splash' ? 'Uploading...' : app.splashScreen ? 'Uploaded and exported under branding/.' : 'Optional asset.'}
            </span>
          </label>
        </div>
      </div>

      {/* Features */}
      <div className="glass-card p-6">
        <h3 className="font-semibold mb-2">Features</h3>
        <p className="text-sm text-muted mb-4">
          Sensitive data access is intentionally excluded. This bundle only supports transparent telemetry and safe WebView hardening.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FEATURE_DEFINITIONS.map((feat) => (
            <button
              key={feat.key}
              onClick={() => toggleFeature(feat.key)}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left cursor-pointer ${
                app.features[feat.key] ? 'border-primary/30 bg-primary/5' : 'border-border hover:bg-surface-hover'
              }`}
            >
              <feat.icon className={`w-4 h-4 ${app.features[feat.key] ? feat.color : 'text-muted'}`} />
              <span className={`text-sm flex-1 ${app.features[feat.key] ? 'font-medium' : 'text-muted'}`}>{feat.label}</span>
              <div className={`toggle-switch ${app.features[feat.key] ? 'active' : ''}`} style={{ transform: 'scale(0.75)' }} />
            </button>
          ))}
        </div>
      </div>

      {/* Build Log */}
      {app.buildLog && app.buildLog.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="font-semibold mb-3">Build Log</h3>
          <div className="p-3 rounded-xl bg-surface-hover font-mono text-xs space-y-1 max-h-40 overflow-y-auto">
            {app.buildLog.map((line, i) => (
              <p key={i} className="text-muted">{line}</p>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 py-3 rounded-xl gradient-primary text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-5 h-5" />
          Save Changes
        </button>
        <button
          onClick={() => setShowBuildPrompt(true)}
          disabled={app.buildStatus === 'building'}
          className="flex-1 py-3 rounded-xl gradient-accent text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
        >
          {app.buildStatus === 'building' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />}
          Build App
        </button>
        {app.buildStatus === 'completed' && (
          <button
            onClick={() => setShowDownloadPrompt(true)}
            disabled={downloading}
            className="py-3 px-6 rounded-xl bg-success text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
            title="Download"
          >
            {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
          </button>
        )}
      </div>

      {showBuildPrompt && (
        <ArtifactPrompt
          title="Build App"
          description="Choose what the backend should create."
          primaryLabel="Build"
          busy={false}
          onSelect={handleBuild}
          onCancel={() => setShowBuildPrompt(false)}
        />
      )}

      {showDownloadPrompt && (
        <ArtifactPrompt
          title="Download Build"
          description="Choose what you want to download."
          primaryLabel="Download"
          busy={downloading}
          onSelect={handleDownload}
          onCancel={() => setShowDownloadPrompt(false)}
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
