export type UserRole = 'Administrator' | 'Plant Operator' | 'Technician';

export interface User {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: 'Active' | 'Inactive';
}

export interface Site {
  siteId: string;
  siteName: string;
  location: string;
  capacityKw: number;
  batteryCapacityKwh: number;
  installationDate: string;
  gridEmissionFactorKgPerKwh: number; // e.g., 0.417 kg CO2/kWh
  latitude: number;
  longitude: number;
}

export type DeviceType =
  | 'PV String Inverter'
  | 'LFP Battery Bank'
  | 'Smart Energy Meter'
  | 'Irradiance & Temp Sensor';

export type DeviceStatus = 'Online' | 'Warning' | 'Fault' | 'Offline';

export interface Device {
  deviceId: string;
  siteId: string;
  deviceType: DeviceType;
  serialNo: string;
  manufacturer: string;
  model: string;
  ratedPowerKw: number;
  apiToken: string;
  status: DeviceStatus;
  lastHeartbeatUtc: string;
}

export interface Reading {
  readingId: string;
  deviceId: string;
  voltage: number; // Volts (V)
  current: number; // Amperes (A)
  power: number; // Active power (kW)
  energy: number; // Cumulative energy (kWh)
  temperature: number; // Celsius (°C)
  irradianceWm2?: number;
  recordedAt: string; // ISO UTC timestamp
}

export type AlertSeverity = 'Critical' | 'Warning' | 'Info';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED';

export interface Alert {
  alertId: string;
  deviceId: string;
  siteId: string;
  acknowledgedBy: string | null;
  acknowledgedByName?: string | null;
  alertType: string;
  message: string;
  severity: AlertSeverity;
  createdAt: string;
  acknowledgedAt: string | null;
  status: AlertStatus;
}

export type MaintenanceStatus = 'Scheduled' | 'In Progress' | 'Completed';

export interface MaintenanceRecord {
  maintenanceId: string;
  deviceId: string;
  siteId: string;
  technicianId: string;
  technicianName: string;
  workDate: string;
  description: string;
  status: MaintenanceStatus;
}

export interface EnergyReport {
  reportId: string;
  siteId: string;
  siteName: string;
  generatedBy: string;
  generatedByName: string;
  periodStart: string;
  periodEnd: string;
  energyTotalKwh: number;
  averagePowerKw: number;
  peakPowerKw: number;
  co2AvoidedKg: number;
  batteryThroughputKwh: number;
  generatedAt: string;
}

export type BatteryMode = 'Charging' | 'Discharging' | 'Standby' | 'Full';

export interface BatteryTelemetry {
  socPercent: number; // 0 - 100
  sohPercent: number; // State of Health %
  capacityKwh: number;
  storedEnergyKwh: number;
  powerKw: number; // positive = charging, negative = discharging
  voltageV: number;
  currentA: number;
  cellTempC: number;
  cycleCount: number;
  mode: BatteryMode;
  estimatedBackupHours: number;
}

export interface CarbonMetrics {
  co2AvoidedTodayKg: number;
  co2AvoidedMonthKg: number;
  co2AvoidedLifetimeTonnes: number;
  equivalentTreesPlanted: number;
  equivalentKmNotDriven: number;
  coalAvoidedKg: number;
  homesPoweredDaily: number;
  emissionFactorKgPerKwh: number;
}

export interface PowerFlowSnapshot {
  solarGenerationKw: number;
  loadDemandKw: number;
  batteryPowerKw: number; // + charging, - discharging
  gridExportKw: number; // + exporting to grid, - importing from grid
  irradianceWm2: number;
  ambientTempC: number;
  moduleTempC: number;
  inverterEfficiencyPct: number;
  dailyYieldKwh: number;
  capacityFactorPct: number;
}

export interface HourlyPoint {
  hourLabel: string;
  hour: number;
  solarKw: number;
  loadKw: number;
  batterySocPct: number;
  batteryFlowKw: number;
  gridExportKw: number;
  co2SavedKg: number;
  irradianceWm2: number;
}

export interface HistoricalDayPoint {
  date: string;
  label: string;
  solarKwh: number;
  consumedKwh: number;
  batteryDischargedKwh: number;
  gridExportedKwh: number;
  co2AvoidedKg: number;
  performanceRatioPct: number;
}

export interface MonthlyPoint {
  month: string;
  solarMwh: number;
  co2AvoidedTonnes: number;
  avgEfficiencyPct: number;
  batteryCycles: number;
}

export interface TelemetryPayload {
  deviceId: string;
  apiToken: string;
  voltage: number;
  current: number;
  power: number;
  energy: number;
  temperature: number;
  recordedAt: string;
}

export interface ValidationResult {
  valid: boolean;
  httpStatus: 201 | 200 | 401 | 409 | 422;
  code:
    | 'ACCEPTED'
    | 'DUPLICATE_IDEMPOTENT'
    | 'UNAUTHORIZED_DEVICE'
    | 'OUT_OF_RANGE'
    | 'INVALID_TIMESTAMP';
  message: string;
}
