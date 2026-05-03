'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { useEffect, useState } from 'react';
import { User, Send, CheckCircle } from 'lucide-react';

export default function SettingsPage() {
  const { token, user, login } = useAuth();
  const [telegramId, setTelegramId] = useState('');
  const [telegramName, setTelegramName] = useState('');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    if (!token) return;

    let active = true;

    const loadProfile = async () => {
      try {
        const res = await api.getProfile(token);
        if (!active) return;

        setTelegramId(res.data.telegramChatId || '');
        setTelegramName(res.data.telegramName || '');
        setTelegramUsername(res.data.telegramUsername || '');

        if (!user && res.data) {
          login(token, res.data);
        }
      } catch {
        // ignore
      }
    };

    void loadProfile();

    return () => {
      active = false;
    };
  }, [user, token, login]);

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg(text);
    setMsgType(type);
    setTimeout(() => setMsg(''), 4000);
  };

  const handleConnectTelegram = async () => {
    if (!telegramId) {
      showMsg('Please enter a Telegram Chat ID.', 'error');
      return;
    }

    if (!token) return;

    try {
      const res = await api.connectTelegram(token, telegramId);
      setTelegramId(res.data.telegramChatId || telegramId);
      setTelegramName(res.data.telegramName || '');
      setTelegramUsername(res.data.telegramUsername || '');
      showMsg('Telegram connected successfully.', 'success');

      if (user) {
        login(token, {
          ...user,
          telegramChatId: res.data.telegramChatId,
          telegramName: res.data.telegramName,
          telegramUsername: res.data.telegramUsername,
          telegramVerified: res.data.telegramVerified,
        });
      }
    } catch (err: unknown) {
      showMsg(err instanceof Error ? err.message : 'Failed to connect Telegram', 'error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <h2 className="text-xl font-bold">Settings</h2>

      {msg && (
        <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
          msgType === 'success' ? 'bg-success/10 border border-success/20 text-success' : 'bg-danger/10 border border-danger/20 text-danger'
        }`}>
          <CheckCircle className="w-4 h-4" />
          {msg}
        </div>
      )}

      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <User className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Profile</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Username</label>
            <input
              type="text"
              value={user?.username || ''}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border outline-none transition-all"
              disabled
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              className="w-full px-4 py-3 rounded-xl bg-surface border border-border outline-none transition-all"
              disabled
            />
          </div>
        </div>
      </div>

      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Send className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Telegram Integration</h3>
        </div>
        <p className="text-sm text-muted">
          Send <code className="px-1.5 py-0.5 rounded bg-surface-hover text-primary font-mono text-xs">/start</code> to your bot, then paste the chat ID here to enable safe status commands and alerts.
        </p>

        <div>
          <label className="block text-sm font-medium mb-2">Telegram Chat ID</label>
          <input
            type="text"
            value={telegramId}
            onChange={(e) => setTelegramId(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-mono"
            placeholder="e.g., 123456789"
          />
        </div>

        <div className="space-y-1 text-sm text-muted">
          <p className="font-medium text-foreground">Connected Telegram account</p>
          {telegramName || telegramUsername ? (
            <>
              <p>{telegramName || telegramUsername}</p>
              {telegramUsername && <p className="text-xs">@{telegramUsername}</p>}
              {telegramId && <p className="text-xs">Chat ID: {telegramId}</p>}
            </>
          ) : (
            <p>Not connected yet.</p>
          )}
        </div>

        <button
          onClick={handleConnectTelegram}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-accent text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Connect Telegram
        </button>
      </div>
    </div>
  );
}
