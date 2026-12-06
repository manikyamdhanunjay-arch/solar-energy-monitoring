import type {
  Alert,
  Device,
  EnergyReport,
  HistoricalDayPoint,
  MaintenanceRecord,
  MonthlyPoint,
  Reading,
  Site,
  User,
} from '../types/solar';

export const SEED_USERS: User[] = [
  {
    userId: 'USR-01',
    name: 'Elena Rostova',
    email: 'elena.rostova@heliogrid.io',
    role: 'Plant Operator',
    accountStatus: 'Active',
  },
  {
    userId: 'USR-02',
    name: 'Marcus Vance',
    email: 'marcus.vance@heliogrid.io',
    role: 'Administrator',
    accountStatus: 'Active',
  },
  {
    userId: 'USR-03',
    name: 'Devon Patel',
    email: 'devon.patel@heliogrid.io',
    role: 'Technician',
    accountStatus: 'Active',
  },
];

export const SEED_SITES: Site[] = [
  {
    siteId: 'SITE-A',
    siteName: 'Helios Valley Array',
    location: 'Phoenix, AZ',
    capacityKw: 250,
    batteryCapacityKwh: 420,
    installationDate: '2024-03-14',
    gridEmissionFactorKgPerKwh: 0.417,
    latitude: 33.4484,
    longitude: -112.074,
  },
  {
    siteId: 'SITE-B',
    siteName: 'Mesa Ridge Microgrid',
    location: 'Albuquerque, NM',
    capacityKw: 140,
    batteryCapacityKwh: 260,
    installationDate: '2024-08-22',
    gridEmissionFactorKgPerKwh: 0.452,
    latitude: 35.0844,
    longitude: -106.6504,
  },
  {
    siteId: 'SITE-C',
    siteName: 'Harbor Industrial Rooftop',
    location: 'San Diego, CA',
    capacityKw: 95,
    batteryCapacityKwh: 180,
    installationDate: '2025-01-10',
    gridEmissionFactorKgPerKwh: 0.312,
    latitude: 32.7157,
    longitude: -117.1611,
  },
];

export const SEED_DEVICES: Device[] = [
  {
    deviceId: 'DEV-A01',
    siteId: 'SITE-A',
    deviceType: 'PV String Inverter',
    serialNo: 'INV-HV-250A-01',
    manufacturer: 'SMA Solar',
    model: 'Sunny Tripower CORE2 125kW',
    ratedPowerKw: 125,
    apiToken: 'tok_hv_inv01_9f2a',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:18:00Z',
  },
  {
    deviceId: 'DEV-A02',
    siteId: 'SITE-A',
    deviceType: 'PV String Inverter',
    serialNo: 'INV-HV-250A-02',
    manufacturer: 'SMA Solar',
    model: 'Sunny Tripower CORE2 125kW',
    ratedPowerKw: 125,
    apiToken: 'tok_hv_inv02_7c4b',
    status: 'Warning',
    lastHeartbeatUtc: '2026-12-06T12:17:45Z',
  },
  {
    deviceId: 'DEV-A03',
    siteId: 'SITE-A',
    deviceType: 'LFP Battery Bank',
    serialNo: 'BESS-HV-420K-01',
    manufacturer: 'Fluence',
    model: 'Gridstack LFP 420kWh',
    ratedPowerKw: 190,
    apiToken: 'tok_hv_bess01_3d8e',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:18:02Z',
  },
  {
    deviceId: 'DEV-A04',
    siteId: 'SITE-A',
    deviceType: 'Smart Energy Meter',
    serialNo: 'MTR-HV-MAIN-01',
    manufacturer: 'Schneider Electric',
    model: 'PowerLogic ION9000',
    ratedPowerKw: 300,
    apiToken: 'tok_hv_mtr01_5e1c',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:18:01Z',
  },
  {
    deviceId: 'DEV-A05',
    siteId: 'SITE-A',
    deviceType: 'Irradiance & Temp Sensor',
    serialNo: 'ENV-HV-PYR-01',
    manufacturer: 'Kipp & Zonen',
    model: 'SMP10 Pyranometer + PT100',
    ratedPowerKw: 0,
    apiToken: 'tok_hv_env01_8a3f',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:18:00Z',
  },
  {
    deviceId: 'DEV-B01',
    siteId: 'SITE-B',
    deviceType: 'PV String Inverter',
    serialNo: 'INV-MR-140B-01',
    manufacturer: 'Fronius',
    model: 'Tauro ECO 140kW',
    ratedPowerKw: 140,
    apiToken: 'tok_mr_inv01_6b9d',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:17:58Z',
  },
  {
    deviceId: 'DEV-B02',
    siteId: 'SITE-B',
    deviceType: 'LFP Battery Bank',
    serialNo: 'BESS-MR-260K-01',
    manufacturer: 'BYD Energy',
    model: 'Battery-Box Commercial 260',
    ratedPowerKw: 120,
    apiToken: 'tok_mr_bess01_2a7e',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:17:59Z',
  },
  {
    deviceId: 'DEV-B03',
    siteId: 'SITE-B',
    deviceType: 'Smart Energy Meter',
    serialNo: 'MTR-MR-MAIN-01',
    manufacturer: 'ABB',
    model: 'M4M 30 Modbus',
    ratedPowerKw: 180,
    apiToken: 'tok_mr_mtr01_4f0c',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:17:55Z',
  },
  {
    deviceId: 'DEV-C01',
    siteId: 'SITE-C',
    deviceType: 'PV String Inverter',
    serialNo: 'INV-HR-095C-01',
    manufacturer: 'SolarEdge',
    model: 'SE100K Three-Phase',
    ratedPowerKw: 95,
    apiToken: 'tok_hr_inv01_1c5a',
    status: 'Online',
    lastHeartbeatUtc: '2026-12-06T12:18:03Z',
  },
  {
    deviceId: 'DEV-C02',
    siteId: 'SITE-C',
    deviceType: 'LFP Battery Bank',
    serialNo: 'BESS-HR-180K-01',
    manufacturer: 'Tesla Energy',
    model: 'Megapack Compact 180',
    ratedPowerKw: 85,
    apiToken: 'tok_hr_bess01_9d4f',
    status: 'Fault',
    lastHeartbeatUtc: '2026-12-06T11:42:10Z',
  },
];

export const SEED_READINGS: Reading[] = [
  {
    readingId: 'RD-1001',
    deviceId: 'DEV-A01',
    voltage: 692.4,
    current: 152.8,
    power: 105.8,
    energy: 642.4,
    temperature: 46.2,
    irradianceWm2: 884,
    recordedAt: '2026-12-06T12:15:00Z',
  },
  {
    readingId: 'RD-1002',
    deviceId: 'DEV-A02',
    voltage: 681.0,
    current: 118.4,
    power: 80.6,
    energy: 518.1,
    temperature: 53.8,
    irradianceWm2: 884,
    recordedAt: '2026-12-06T12:15:00Z',
  },
  {
    readingId: 'RD-1003',
    deviceId: 'DEV-A03',
    voltage: 726.4,
    current: 84.5,
    power: 61.4,
    energy: 312.0,
    temperature: 28.4,
    recordedAt: '2026-12-06T12:15:00Z',
  },
  {
    readingId: 'RD-1004',
    deviceId: 'DEV-B01',
    voltage: 704.2,
    current: 164.0,
    power: 115.5,
    energy: 590.2,
    temperature: 42.1,
    irradianceWm2: 912,
    recordedAt: '2026-12-06T12:15:00Z',
  },
  {
    readingId: 'RD-1005',
    deviceId: 'DEV-C01',
    voltage: 678.5,
    current: 108.2,
    power: 73.4,
    energy: 402.8,
    temperature: 39.6,
    irradianceWm2: 790,
    recordedAt: '2026-12-06T12:15:00Z',
  },
];

export const SEED_ALERTS: Alert[] = [
  {
    alertId: 'ALT-904',
    deviceId: 'DEV-A02',
    siteId: 'SITE-A',
    acknowledgedBy: null,
    acknowledgedByName: null,
    alertType: 'String Output Imbalance',
    message:
      'Inverter INV-HV-250A-02 String B4 is tracking 23.8% below String A1 under clear irradiance (884 W/m²). Possible soiling or shaded bypass diode.',
    severity: 'Warning',
    createdAt: '2026-12-06T11:32:00Z',
    acknowledgedAt: null,
    status: 'OPEN',
  },
  {
    alertId: 'ALT-903',
    deviceId: 'DEV-C02',
    siteId: 'SITE-C',
    acknowledgedBy: null,
    acknowledgedByName: null,
    alertType: 'Battery BMS Heartbeat Timeout',
    message:
      'LFP Battery Bank BESS-HR-180K-01 missed 3 consecutive Modbus TCP polling intervals (> 15 min offline).',
    severity: 'Critical',
    createdAt: '2026-12-06T11:57:00Z',
    acknowledgedAt: null,
    status: 'OPEN',
  },
  {
    alertId: 'ALT-902',
    deviceId: 'DEV-B02',
    siteId: 'SITE-B',
    acknowledgedBy: 'USR-03',
    acknowledgedByName: 'Devon Patel',
    alertType: 'Cell Balancing Cycle Active',
    message:
      'Battery rack BESS-MR-260K-01 initiated automated top-balancing at 98.4% SOC; charge rate tapered to 0.15C.',
    severity: 'Info',
    createdAt: '2026-12-06T09:14:00Z',
    acknowledgedAt: '2026-12-06T09:22:00Z',
    status: 'ACKNOWLEDGED',
  },
  {
    alertId: 'ALT-901',
    deviceId: 'DEV-A01',
    siteId: 'SITE-A',
    acknowledgedBy: 'USR-01',
    acknowledgedByName: 'Elena Rostova',
    alertType: 'Grid Voltage Swell Recovered',
    message:
      'AC phase L2 briefly peaked at 254.2V; inverter rode through per IEEE 1547 and normalized within 40 seconds.',
    severity: 'Warning',
    createdAt: '2026-12-05T16:45:00Z',
    acknowledgedAt: '2026-12-05T16:51:00Z',
    status: 'ACKNOWLEDGED',
  },
];

export const SEED_MAINTENANCE: MaintenanceRecord[] = [
  {
    maintenanceId: 'MNT-412',
    deviceId: 'DEV-A01',
    siteId: 'SITE-A',
    technicianId: 'USR-03',
    technicianName: 'Devon Patel',
    workDate: '2026-12-02',
    description:
      'Cleaned inverter intake air filters, verified DC combiner fuse torque, and updated Modbus gateway firmware to v3.4.2.',
    status: 'Completed',
  },
  {
    maintenanceId: 'MNT-411',
    deviceId: 'DEV-A03',
    siteId: 'SITE-A',
    technicianId: 'USR-03',
    technicianName: 'Devon Patel',
    workDate: '2026-11-28',
    description:
      'Performed quarterly LFP rack thermal imaging scan; maximum cell delta measured at 1.4°C (nominal).',
    status: 'Completed',
  },
  {
    maintenanceId: 'MNT-410',
    deviceId: 'DEV-C02',
    siteId: 'SITE-C',
    technicianId: 'USR-03',
    technicianName: 'Devon Patel',
    workDate: '2026-12-06',
    description:
      'Dispatched to inspect RS485/Ethernet telemetry gateway link on Harbor Rooftop battery enclosure.',
    status: 'In Progress',
  },
];

export const SEED_REPORTS: EnergyReport[] = [
  {
    reportId: 'RPT-261101',
    siteId: 'SITE-A',
    siteName: 'Helios Valley Array',
    generatedBy: 'USR-01',
    generatedByName: 'Elena Rostova',
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    energyTotalKwh: 36420.5,
    averagePowerKw: 50.58,
    peakPowerKw: 238.4,
    co2AvoidedKg: 15187.3,
    batteryThroughputKwh: 8940.0,
    generatedAt: '2026-12-01T08:05:00Z',
  },
  {
    reportId: 'RPT-261102',
    siteId: 'SITE-B',
    siteName: 'Mesa Ridge Microgrid',
    generatedBy: 'USR-01',
    generatedByName: 'Elena Rostova',
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    energyTotalKwh: 20185.0,
    averagePowerKw: 28.03,
    peakPowerKw: 134.2,
    co2AvoidedKg: 9123.6,
    batteryThroughputKwh: 5210.4,
    generatedAt: '2026-12-01T08:12:00Z',
  },
];

/**
 * Deterministic 30-day historical generation, battery, and carbon dataset per site.
 */
export function generateHistoricalDailyData(site: Site): HistoricalDayPoint[] {
  const days: HistoricalDayPoint[] = [];
  const baseDate = new Date('2026-12-06T00:00:00Z');
  const seedHash = site.siteId.charCodeAt(site.siteId.length - 1);

  for (let i = 29; i >= 0; i--) {
    const d = new Date(baseDate.getTime() - i * 86400 * 1000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });

    // Deterministic weather wave
    const wave = Math.sin((i + seedHash) * 0.72) * 0.14 + Math.cos(i * 0.35) * 0.08;
    const weatherFactor = Math.max(0.62, Math.min(1.06, 0.91 + wave));
    const solarKwh = Number((site.capacityKw * 5.25 * weatherFactor).toFixed(1));
    const consumedKwh = Number((site.capacityKw * 3.6 * (0.94 + Math.sin(i * 0.9) * 0.08)).toFixed(1));
    const batteryDischargedKwh = Number(
      Math.min(site.batteryCapacityKwh * 0.82, solarKwh * 0.28).toFixed(1)
    );
    const gridExportedKwh = Number(Math.max(0, solarKwh - consumedKwh).toFixed(1));
    const co2AvoidedKg = Number((solarKwh * site.gridEmissionFactorKgPerKwh).toFixed(1));
    const performanceRatioPct = Number((81.5 + weatherFactor * 5.8).toFixed(1));

    days.push({
      date: iso,
      label,
      solarKwh,
      consumedKwh,
      batteryDischargedKwh,
      gridExportedKwh,
      co2AvoidedKg,
      performanceRatioPct,
    });
  }

  return days;
}

/**
 * Deterministic 12-month seasonal solar yield & carbon reduction summary per site.
 */
export function generateMonthlyData(site: Site): MonthlyPoint[] {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const seasonalCurve = [0.68, 0.78, 0.92, 1.04, 1.14, 1.22, 1.18, 1.12, 1.0, 0.88, 0.75, 0.66];

  return months.map((month, idx) => {
    const solarMwh = Number(((site.capacityKw * 4.8 * 30 * seasonalCurve[idx]) / 1000).toFixed(2));
    const co2AvoidedTonnes = Number((solarMwh * site.gridEmissionFactorKgPerKwh).toFixed(2));
    const avgEfficiencyPct = Number((95.6 + (1.1 - Math.abs(idx - 4) * 0.14)).toFixed(1));
    const batteryCycles = Math.round(24 + seasonalCurve[idx] * 8);
    return {
      month,
      solarMwh,
      co2AvoidedTonnes,
      avgEfficiencyPct,
      batteryCycles,
    };
  });
}
