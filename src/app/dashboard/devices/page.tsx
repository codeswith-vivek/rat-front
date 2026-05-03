'use client';

import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { COMMAND_DEFINITIONS } from '@/lib/features';
import { useCallback, useEffect, useState } from 'react';
import {
  Smartphone,
  Battery,
  Wifi,
  Clock,
  Trash2,
  Terminal,
  ChevronDown,
  ChevronUp,
  Send,
  HeartPulse,
  ShieldCheck,
  Loader2,
} from 'lucide-react';

interface Device {
  _id: string;
  deviceId: string;
  deviceName: string;
  deviceModel: string;
  manufacturer: string;
  androidVersion: string;
  appVersion?: string;
  isOnline: boolean;
  lastSeen: string;
  batteryLevel: number;
  isCharging: boolean;
  networkType: string;
  enabledFeatures: string[];
  consentGiven: boolean;
  appHealth?: {
    uptimeSeconds?: number;
    lastSyncAt?: string;
    lastError?: string | null;
  };
}

export default function DevicesPage() {
  const { token, user } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [cmdResult, setCmdResult] = useState('');
  const [activeCommand, setActiveCommand] = useState<string | null>(null);

  const fetchDevices = useCallback(async (activeToken: string) => {
    const res = await api.getDevices(activeToken);
    setDevices(res.data);
  }, []);

  useEffect(() => {
    if (!token) return;

    let active = true;

    const loadDevices = async () => {
      try {
        const res = await api.getDevices(token);
        if (!active) return;
        setDevices(res.data);
      } catch {
        // ignore
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDevices();

    return () => {
      active = false;
    };
  }, [token, fetchDevices]);

  useEffect(() => {
    if (!token || !user?.id) return;

    const socket = new WebSocket(api.getAdminSocketUrl(token, user.id));
    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);

        if (payload.type === 'device_online' || payload.type === 'device_offline') {
          void fetchDevices(token);
          return;
        }

        if (payload.type === 'device_response') {
          setCmdResult(`${payload.command}: ${JSON.stringify(payload.response)}`);
          setActiveCommand(null);
          void fetchDevices(token);
          setTimeout(() => setCmdResult(''), 6000);
        }
      } catch {
        setActiveCommand(null);
      }
    };

    socket.onclose = () => {
      setActiveCommand(null);
    };

    return () => socket.close();
  }, [token, user?.id, fetchDevices]);

  const handleCommand = async (deviceId: string, command: string) => {
    if (!token) return;
    try {
      setActiveCommand(`${deviceId}:${command}`);
      const res = await api.sendCommand(token, deviceId, command);
      setCmdResult(`Command "${command}" sent. Action ID: ${res.data.actionId}`);
      setTimeout(() => setCmdResult(''), 4000);
    } catch (err: unknown) {
      setCmdResult(err instanceof Error ? err.message : 'Command failed');
      setActiveCommand(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token || !confirm('Remove this device?')) return;
    await api.removeDevice(token, id);
    setDevices((currentDevices) => currentDevices.filter((device) => device._id !== id));
  };

  if (loading) {
    return <div className="space-y-4">{[1, 2].map(i => <div key={i} className="glass-card p-6 h-28 shimmer" />)}</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-bold">Devices</h2>
        <p className="text-sm text-muted">{devices.length} registered | {devices.filter(d => d.isOnline).length} online</p>
      </div>

      {cmdResult && (
        <div className="p-3 rounded-xl bg-info/10 border border-info/20 text-info text-sm">{cmdResult}</div>
      )}

      {devices.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Smartphone className="w-12 h-12 text-muted mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No devices registered</h3>
          <p className="text-muted">Devices will appear here once they install the generated build bundle and accept on-device consent.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {devices.map((device) => (
            <div key={device._id} className="glass-card overflow-hidden">
              <div
                className="p-5 flex items-center gap-4 cursor-pointer"
                onClick={() => setExpanded(expanded === device._id ? null : device._id)}
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-surface-hover flex items-center justify-center">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-surface ${
                    device.isOnline ? 'bg-success pulse-dot' : 'bg-muted'
                  }`} />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold">{device.deviceName}</h3>
                  <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                    <span>{device.deviceModel}</span>
                    <span>Android {device.androidVersion}</span>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-4 text-sm text-muted">
                  <div className="flex items-center gap-1.5">
                    <Battery className="w-4 h-4" />
                    <span>{device.batteryLevel}%{device.isCharging ? ' (charging)' : ''}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Wifi className="w-4 h-4" />
                    <span>{device.networkType}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{new Date(device.lastSeen).toLocaleTimeString()}</span>
                  </div>
                </div>

                {expanded === device._id ? <ChevronUp className="w-5 h-5 text-muted" /> : <ChevronDown className="w-5 h-5 text-muted" />}
              </div>

              {expanded === device._id && (
                <div className="border-t border-border p-5 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div className="p-3 rounded-xl bg-surface-hover">
                      <p className="text-xs text-muted mb-1">Manufacturer</p>
                      <p className="font-medium">{device.manufacturer || 'N/A'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-hover">
                      <p className="text-xs text-muted mb-1">App Version</p>
                      <p className="font-medium">{device.appVersion || 'N/A'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-hover">
                      <p className="text-xs text-muted mb-1">Features</p>
                      <p className="font-medium">{device.enabledFeatures?.length || 0} active</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-hover">
                      <p className="text-xs text-muted mb-1">Consent</p>
                      <p className="font-medium">{device.consentGiven ? 'Accepted' : 'Missing'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-surface-hover flex items-start gap-3">
                      <HeartPulse className="w-4 h-4 text-primary mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">App Health</p>
                        <p className="text-xs text-muted">
                          Uptime: {device.appHealth?.uptimeSeconds ? `${Math.floor(device.appHealth.uptimeSeconds / 60)} min` : 'Unknown'}
                        </p>
                        <p className="text-xs text-muted">
                          Last error: {device.appHealth?.lastError || 'none'}
                        </p>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-surface-hover flex items-start gap-3">
                      <ShieldCheck className="w-4 h-4 text-primary mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Visibility</p>
                        <p className="text-xs text-muted">
                          Foreground notification and explicit consent are always required.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Terminal className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">Quick Commands</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {COMMAND_DEFINITIONS.map((commandDefinition) => (
                        <button
                          key={commandDefinition.cmd}
                          onClick={(event) => {
                            event.stopPropagation();
                            handleCommand(device._id, commandDefinition.cmd);
                          }}
                          disabled={!device.isOnline || !device.enabledFeatures?.includes(commandDefinition.feature)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          {activeCommand === `${device._id}:${commandDefinition.cmd}`
                            ? <Loader2 className="w-3 h-3 animate-spin" />
                            : <Send className="w-3 h-3" />}
                          {commandDefinition.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={() => handleDelete(device._id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove Device
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
