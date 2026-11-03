import { Link } from "react-router-dom";
import { Droplets, Settings, WifiOff, Loader2, Power, Wifi } from "lucide-react";
import { motion } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import { useMQTT } from "@/hooks/useMQTT";
import { useLevelAlerts } from "@/hooks/useLevelAlerts";
import { useDevices } from "@/hooks/useDevices";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useRef, useMemo } from "react";
import cuvotoLogo from "@/assets/cuvoto-logo.jpeg";
import NotificationButton from "@/components/NotificationButton";
import LiveDeviceCard from "@/components/dashboard/LiveDeviceCard";

const DashboardPage = () => {
  const { devices, loading: devicesLoading, updateDeviceState, updateLocalSettings } = useDevices();
  const { user } = useAuth();

  const registeredMacs = useMemo(() => devices.map((d) => d.mac_id), [devices]);
  const { telemetryMap, connected, motorCommandStatus, publishMotorCommand } = useMQTT(registeredMacs);
  const deviceNames = useMemo(
    () => Object.fromEntries(devices.map((d) => [d.mac_id.toUpperCase(), d.device_name])),
    [devices]
  );
  useLevelAlerts(telemetryMap, deviceNames);

  // Persist last known state to DB (debounced, only on actual MQTT data)
  const lastPersistedRef = useRef<Record<string, number>>({});
  useEffect(() => {
    Object.entries(telemetryMap).forEach(([mac, data]) => {
      const now = Date.now();
      const lastTime = lastPersistedRef.current[mac] || 0;
      // Persist at most every 30 seconds per device
      if (now - lastTime > 30000) {
        lastPersistedRef.current[mac] = now;
        updateDeviceState(mac, {
          last_water_level: data.waterLevel,
          last_temperature: data.temperature,
          last_tds: data.salinity,
          last_motor_status: data.motorRunning ? "on" : "off",
          last_seen_at: new Date().toISOString(),
        });
      }
    });
  }, [telemetryMap]);

  return (
    <div className="min-h-screen bg-cuvoto-gradient bg-dashboard-glow text-foreground dark">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-cuvoto-navy/70 border-b border-cuvoto-border-dark pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={cuvotoLogo} alt="CUVOTO" className="w-9 h-9 rounded-xl object-contain bg-card ring-1 ring-cuvoto-border-dark" />
            <div className="min-w-0">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-gradient-cuvoto">CUVOTO</span>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground -mt-0.5">Smart Things</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/local"
              title="Control via device hotspot (offline)"
              className="flex items-center gap-1.5 rounded-full border border-cuvoto-orange/30 bg-cuvoto-orange/10 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-cuvoto-orange"
            >
              <Wifi className="w-3 h-3" />
              HOTSPOT
            </Link>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold border ${connected ? "text-cuvoto-green border-cuvoto-green/30 bg-cuvoto-green/10" : "text-destructive border-destructive/30 bg-destructive/10"}`}>
              {connected ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-cuvoto-green animate-pulse-live" />
                  LIVE
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" />
                  OFFLINE
                </>
              )}
            </div>
            <NotificationButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pb-28 sm:px-6">
        <div className="mt-5 mb-3">
          <p className="text-xs text-muted-foreground">Welcome back{user?.email ? `, ${user.email.split("@")[0]}` : ""}</p>
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">My Devices</h2>
            {devicesLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
        </div>

        {devicesLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : devices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Droplets className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-semibold">No devices registered</p>
            <p className="text-xs">Add a device to start monitoring</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 mt-2">
            {devices.map((device, i) => {
              const live = telemetryMap[device.mac_id.toUpperCase()];
              return (
                <LiveDeviceCard
                  key={device.id}
                  device={device}
                  mqttTelemetry={live}
                  mqttStatus={motorCommandStatus}
                  onMqttCommand={(cmd) => publishMotorCommand(device.mac_id, cmd)}
                  onUpdateLocalSettings={(updates) => updateLocalSettings(device.id, updates)}
                  index={i}
                />
              );
            })}
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-[10px] text-muted-foreground mt-8">
          © 2026 CUVOTO PVT LTD. All rights reserved.
        </p>
      </main>

      <BottomNav />
    </div>
  );
};

export default DashboardPage;
