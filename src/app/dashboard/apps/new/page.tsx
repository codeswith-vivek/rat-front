'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { FEATURE_DEFINITIONS, FEATURE_DEFAULTS } from '@/lib/features';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, Package, Sparkles, ArrowLeft, Rocket } from 'lucide-react';

export default function NewAppPage() {
  const { token } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [appIcon, setAppIcon] = useState<File | null>(null);
  const [splashScreen, setSplashScreen] = useState<File | null>(null);

  const [form, setForm] = useState({
    appName: '',
    packageName: '',
    websiteUrl: '',
    appVersion: '1.0.0',
  });

  const [features, setFeatures] = useState<Record<string, boolean>>(
    FEATURE_DEFAULTS
  );

  const toggleFeature = (key: string) => {
    setFeatures(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAll = (on: boolean) => {
    setFeatures(Object.fromEntries(FEATURE_DEFINITIONS.map(f => [f.key, on])));
  };

  const handleSubmit = async () => {
    if (!token) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.createApp(token, { ...form, features });
      const appId = res.data._id as string;
      if (appIcon) {
        await api.uploadAsset(token, appId, 'icon', appIcon);
      }
      if (splashScreen) {
        await api.uploadAsset(token, appId, 'splash', splashScreen);
      }
      router.push('/dashboard/apps');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create app');
    } finally {
      setLoading(false);
    }
  };

  const enabledCount = Object.values(features).filter(Boolean).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-xl hover:bg-surface-hover transition-colors cursor-pointer">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-bold">Create New App</h2>
          <p className="text-sm text-muted">Step {step} of 2</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-border overflow-hidden">
        <div className="h-full rounded-full gradient-primary transition-all duration-500" style={{ width: `${step * 50}%` }} />
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>
      )}

      {/* Step 1: App details */}
      {step === 1 && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold">App Configuration</h3>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Website URL *</label>
            <input
              id="input-website-url"
              type="url"
              value={form.websiteUrl}
              onChange={e => setForm({ ...form, websiteUrl: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              placeholder="https://example.com"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">App Name *</label>
              <input
                id="input-app-name"
                type="text"
                value={form.appName}
                onChange={e => setForm({ ...form, appName: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                placeholder="My App"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Package Name *</label>
              <input
                id="input-package-name"
                type="text"
                value={form.packageName}
                onChange={e => setForm({ ...form, packageName: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                placeholder="com.example.myapp"
                required
              />
            </div>
          </div>

          <div className="w-1/2">
            <label className="block text-sm font-medium mb-2">Version</label>
            <input
              type="text"
              value={form.appVersion}
              onChange={e => setForm({ ...form, appVersion: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              placeholder="1.0.0"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-sm font-medium mb-2">App Icon</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => setAppIcon(e.target.files?.[0] || null)}
                className="block w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-primary"
              />
              <span className="mt-2 block text-xs text-muted">{appIcon?.name || 'Optional. Included in the exported bundle under branding/.'}</span>
            </label>

            <label className="block">
              <span className="block text-sm font-medium mb-2">Splash Screen</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => setSplashScreen(e.target.files?.[0] || null)}
                className="block w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-primary"
              />
              <span className="mt-2 block text-xs text-muted">{splashScreen?.name || 'Optional. Included in the exported bundle under branding/.'}</span>
            </label>
          </div>

          <button
            onClick={() => {
              if (!form.websiteUrl || !form.appName || !form.packageName) {
                setError('Please fill all required fields');
                return;
              }
              setError('');
              setStep(2);
            }}
            className="w-full py-3 rounded-xl gradient-primary text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            Continue to Features
          </button>
        </div>
      )}

      {/* Step 2: Feature toggles */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-semibold">Feature Selection</h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted">{enabledCount}/{FEATURE_DEFINITIONS.length} enabled</span>
                <button
                  onClick={() => toggleAll(true)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                >
                  All On
                </button>
                <button
                  onClick={() => toggleAll(false)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-surface-hover text-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  All Off
                </button>
              </div>
            </div>

            <p className="text-sm text-muted mb-5">
              Only selected telemetry and device-management features will be included in the Android build bundle.
              Every enrolled device must opt in with a visible foreground notification.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FEATURE_DEFINITIONS.map((feat) => (
                <button
                  key={feat.key}
                  onClick={() => toggleFeature(feat.key)}
                  className={`
                    flex items-center gap-3 p-4 rounded-xl border transition-all text-left cursor-pointer
                    ${features[feat.key]
                      ? 'border-primary/30 bg-primary/5'
                      : 'border-border hover:border-border hover:bg-surface-hover'
                    }
                  `}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    features[feat.key] ? 'bg-primary/10' : 'bg-surface-hover'
                  }`}>
                    <feat.icon className={`w-5 h-5 ${features[feat.key] ? feat.color : 'text-muted'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${features[feat.key] ? '' : 'text-muted'}`}>{feat.label}</p>
                    <p className="text-xs text-muted truncate">{feat.desc}</p>
                  </div>
                  <div className={`toggle-switch ${features[feat.key] ? 'active' : ''}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="flex-1 py-3 rounded-xl border border-border text-sm font-semibold hover:bg-surface-hover transition-colors cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 py-3 rounded-xl gradient-primary text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Rocket className="w-5 h-5" />
                  Create App
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
