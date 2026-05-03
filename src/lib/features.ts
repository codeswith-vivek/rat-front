import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Battery,
  Cpu,
  HeartPulse,
  Power,
  Send,
  ShieldCheck,
  Wifi,
} from 'lucide-react';

export interface FeatureDefinition {
  key: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  color: string;
  defaultEnabled: boolean;
}

export interface CommandDefinition {
  cmd: string;
  label: string;
  feature: string;
}

export const FEATURE_DEFINITIONS: FeatureDefinition[] = [
  {
    key: 'deviceInfo',
    label: 'Device Info',
    desc: 'Hardware and operating system summary for the enrolled device.',
    icon: Cpu,
    color: 'text-sky-500',
    defaultEnabled: true,
  },
  {
    key: 'battery',
    label: 'Battery Status',
    desc: 'Charge level and charging state reporting.',
    icon: Battery,
    color: 'text-amber-500',
    defaultEnabled: true,
  },
  {
    key: 'network',
    label: 'Network Status',
    desc: 'Connection transport and reachability telemetry.',
    icon: Wifi,
    color: 'text-cyan-500',
    defaultEnabled: true,
  },
  {
    key: 'telegramAlerts',
    label: 'Telegram Alerts',
    desc: 'Server-side alerts sent to your verified Telegram chat.',
    icon: Send,
    color: 'text-blue-500',
    defaultEnabled: true,
  },
  {
    key: 'heartbeat',
    label: 'Heartbeat Check-ins',
    desc: 'Periodic secure health pings from the Android app.',
    icon: Activity,
    color: 'text-emerald-500',
    defaultEnabled: true,
  },
  {
    key: 'appHealth',
    label: 'App Health Reports',
    desc: 'App uptime and error-state reporting for the managed app.',
    icon: HeartPulse,
    color: 'text-rose-500',
    defaultEnabled: true,
  },
  {
    key: 'safeBrowsing',
    label: 'Safe Browsing',
    desc: 'Hardened WebView settings and external-link isolation.',
    icon: ShieldCheck,
    color: 'text-indigo-500',
    defaultEnabled: true,
  },
  {
    key: 'launchAtBoot',
    label: 'Launch At Boot',
    desc: 'Restart consent-based management after device reboot.',
    icon: Power,
    color: 'text-slate-500',
    defaultEnabled: false,
  },
];

export const FEATURE_DEFAULTS = Object.fromEntries(
  FEATURE_DEFINITIONS.map(({ key, defaultEnabled }) => [key, defaultEnabled])
);

export const COMMAND_DEFINITIONS: CommandDefinition[] = [
  {
    cmd: 'get_device_info',
    label: 'Device Info',
    feature: 'deviceInfo',
  },
  {
    cmd: 'get_battery',
    label: 'Battery',
    feature: 'battery',
  },
  {
    cmd: 'get_network',
    label: 'Network',
    feature: 'network',
  },
  {
    cmd: 'get_app_health',
    label: 'App Health',
    feature: 'appHealth',
  },
  {
    cmd: 'sync_now',
    label: 'Sync Now',
    feature: 'heartbeat',
  },
];
