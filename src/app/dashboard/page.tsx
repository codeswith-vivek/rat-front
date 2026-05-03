'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { useEffect, useState } from 'react';
import { Package, Smartphone, Wifi, CheckCircle, Activity, Clock, TrendingUp, Zap } from 'lucide-react';

interface Stats {
  totalApps: number;
  totalDevices: number;
  onlineDevices: number;
  totalBuilds: number;
}

interface LogEntry {
  action: string;
  status: string;
  timestamp: string;
  details?: { method?: string; path?: string };
}

export default function DashboardPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<Stats>({ totalApps: 0, totalDevices: 0, onlineDevices: 0, totalBuilds: 0 });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    api.getDashboardStats(token)
      .then((res) => {
        setStats(res.data.stats);
        setLogs(res.data.recentLogs || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const statCards = [
    { label: 'Total Apps', value: stats.totalApps, icon: Package, color: 'from-sky-500 to-cyan-500', bg: 'bg-sky-500/10' },
    { label: 'Devices', value: stats.totalDevices, icon: Smartphone, color: 'from-cyan-500 to-teal-500', bg: 'bg-cyan-500/10' },
    { label: 'Online', value: stats.onlineDevices, icon: Wifi, color: 'from-emerald-500 to-green-500', bg: 'bg-emerald-500/10' },
    { label: 'Builds', value: stats.totalBuilds, icon: CheckCircle, color: 'from-amber-500 to-orange-500', bg: 'bg-amber-500/10' },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="glass-card p-6 h-28 shimmer" />
          ))}
        </div>
        <div className="glass-card p-6 h-64 shimmer" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card p-6 gradient-mesh relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-primary">Dashboard Overview</span>
          </div>
          <h2 className="text-2xl font-bold mb-1">Welcome back!</h2>
          <p className="text-muted">Here&apos;s what&apos;s happening across your consent-based WebView deployments today.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="glass-card p-5 group">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-11 h-11 rounded-xl ${card.bg} flex items-center justify-center`}>
                <card.icon className={`w-5 h-5 bg-gradient-to-r ${card.color} bg-clip-text`} style={{ color: 'var(--primary)' }} />
              </div>
              <TrendingUp className="w-4 h-4 text-success opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-sm text-muted">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Recent Activity</h3>
        </div>
        {logs.length === 0 ? (
          <div className="text-center py-10">
            <Clock className="w-10 h-10 text-muted mx-auto mb-3" />
            <p className="text-muted">No recent activity yet</p>
            <p className="text-sm text-muted">Actions will appear here as you use the platform</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.slice(0, 8).map((log, index) => (
              <div key={index} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-hover transition-colors">
                <div className={`w-2 h-2 rounded-full ${
                  log.status === 'success' ? 'bg-success' : log.status === 'failure' ? 'bg-danger' : 'bg-warning'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{log.action.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted">{log.details?.path || ''}</p>
                </div>
                <span className="text-xs text-muted whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
