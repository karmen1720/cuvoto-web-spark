import DeviceCard from "@/components/dashboard/DeviceCard";
import { useLocalDevice } from "@/hooks/useLocalDevice";
import type { Device } from "@/hooks/useDevices";
import type { DeviceTelemetry, MotorCommandStatus } from "@/hooks/useMQTT";

interface LiveDeviceCardProps {
  device: Device;
  mqttTelemetry?: DeviceTelemetry;
  mqttStatus: MotorCommandStatus;
  onMqttCommand: (cmd: "start" | "stop" | "continue") => void;
  index: number;
  onUpdateLocalSettings: (id: string, updates: { local_ip?: string | null; connection_mode?: string }) => void;
}

/**
 * Chooses the data source per device: Cloud (MQTT) or Local (direct HTTP polling
 * of the device on the LAN / its hotspot at http://<local_ip>). Falls back to
 * cloud telemetry while no local address is saved or the local device is offline.
 */
const LiveDeviceCard = ({ device, mqttTelemetry, mqttStatus, onMqttCommand, index, onUpdateLocalSettings }: LiveDeviceCardProps) => {
  const localMode = device.connection_mode === "local";
  const canLocal = !!device.local_ip;
  const { telemetry: localTelemetry, cmdStatus, sendCommand } = useLocalDevice(device.local_ip ?? null, localMode && canLocal);

  const telemetry = localMode && canLocal ? localTelemetry : mqttTelemetry;
  const motorCommandStatus = localMode && canLocal ? cmdStatus : mqttStatus;
  const onMotorCommand = localMode && canLocal ? sendCommand : onMqttCommand;

  return (
    <DeviceCard
      device={device}
      liveTelemetry={telemetry}
      motorCommandStatus={motorCommandStatus}
      onMotorCommand={onMotorCommand}
      index={index}
      onUpdateLocalSettings={(updates) => onUpdateLocalSettings(device.id, updates)}
    />
  );
};

export default LiveDeviceCard;
