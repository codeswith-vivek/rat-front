'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { useEffect, useState } from 'react';
import { Shield, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

interface Log {
  _id: string;
  action: string;
  status: string;
  timestamp: string;
  ipAddress: string;
  details?: { method?: string; path?: string };
}

const ACTION_FILTERS = [
  'all', 'login', 'register', 'app_create', 'app_build',
  'device_register', 'device_command', 'bot_command',
];

export default function LogsPage() {
  const { token } = useAuth();
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!token) return;

    let active = true;

    const loadLogs = async () => {
      try {
        const res = await api.getAuditLogs(token, page);
        if (!active) return;
        setLogs(res.data.logs);
        setTotalPages(res.data.pagination.pages);
      } catch {
        // ignore
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadLogs();

    return () => {
      active = false;
    };
  }, [token, page]);

  const filtered = filter === 'all' ? logs : logs.filter(l => l.action === filter);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Audit Logs</h2>
          <p className="text-sm text-muted">Security and activity tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted" />
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface border border-border text-sm outline-none focus:border-primary"
          >
            {ACTION_FILTERS.map(f => (
              <option key={f} value={f}>{f === 'all' ? 'All Actions' : f.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-10 h-10 text-muted mx-auto mb-3" />
            <p className="text-muted">No logs found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-4 font-medium">Action</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium hidden sm:table-cell">Details</th>
                  <th className="p-4 font-medium hidden md:table-cell">IP</th>
                  <th className="p-4 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => (
                  <tr key={log._id} className="border-b border-border/50 hover:bg-surface-hover transition-colors">
                    <td className="p-4 font-medium">{log.action.replace(/_/g, ' ')}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                        log.status === 'success' ? 'bg-success/10 text-success'
                        : log.status === 'failure' ? 'bg-danger/10 text-danger'
                        : 'bg-warning/10 text-warning'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-4 text-muted hidden sm:table-cell font-mono text-xs">
                      {log.details?.method} {log.details?.path}
                    </td>
                    <td className="p-4 text-muted hidden md:table-cell font-mono text-xs">{log.ipAddress}</td>
                    <td className="p-4 text-muted whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-border">
            <span className="text-sm text-muted">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setLoading(true);
                  setPage(p => Math.max(1, p - 1));
                }}
                disabled={page === 1}
                className="p-2 rounded-lg hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setLoading(true);
                  setPage(p => Math.min(totalPages, p + 1));
                }}
                disabled={page === totalPages}
                className="p-2 rounded-lg hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
