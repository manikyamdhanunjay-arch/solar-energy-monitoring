import type {
  Alert,
  BatteryMode,
  BatteryTelemetry,
  CarbonMetrics,
  Device,
  EnergyReport,
  HistoricalDayPoint,
  HourlyPoint,
  PowerFlowSnapshot,
  Reading,
  Site,
  TelemetryPayload,
  UserRole,
  ValidationResult,
} from '../types/solar';

// Physical validation bounds per engineering specification
export const TELEMETRY_BOUNDS = {
  minVoltageV: 0,
  maxVoltageV: 1500,
  minCurrentA: 0,
  maxCurrentA: 600,
  minPowerKw: 0,
  maxPowerKw: 2000,
  minEnergyKwh: 0,
  minTempC: -40,
  maxTempC: 110,
} as const;

// EPA / IEA reference conversion constants
export const CARBON_CONSTANTS = {
  defaultGridEmissionKgPerKwh: 0.417,
  kgCo2PerTreePerYear: 21.77,
  kgCo2PerPassengerKm: 0.192,
  kgCoalPerKwh: 0.45,
  avgHomeDailyKwh: 29.0,
} as const;

/**
 * Deterministic diurnal solar irradiance curve (W/m^2) for a given hour [0..24)
 * and cloud attenuation factor [0.15..1.0].
 */
export function computeDiurnalIrradiance(hour: number, cloudCoverPct: number): number {
  const sunrise = 6.0;
  const sunset = 19.0;
  if (hour <= sunrise || hour >= sunset) {
    return 0;
  }
  const normalized = (hour - sunrise) / (sunset - sunrise); // 0..1
  const clearSky = Math.sin(normalized * Math.PI) ** 1.35 * 1020;
  const attenuation = 1 - Math.max(0, Math.min(85, cloudCoverPct)) / 100 * 0.78;
  return Math.max(0, Number((clearSky * attenuation).toFixed(1)));
}

/**
 * Computes live PV active power generation (kW) with thermal derating.
 */
export function computeSolarPowerKw(
  ratedCapacityKw: number,
  irradianceWm2: number,
  ambientTempC: number
): { powerKw: number; moduleTempC: number; efficiencyPct: number } {
  if (irradianceWm2 <= 2 || ratedCapacityKw <= 0) {
    return {
      powerKw: 0,
      moduleTempC: Number(ambientTempC.toFixed(1)),
      efficiencyPct: 0,
    };
  }
  // NOCT approximation: T_cell = T_amb + ((NOCT - 20) / 800) * G
  const moduleTempC = ambientTempC + ((45 - 20) / 800) * irradianceWm2;
  // Standard silicon temperature coefficient: -0.38% per °C above 25°C
  const tempDerate = 1 - Math.max(0, moduleTempC - 25) * 0.0038;
  const inverterEff = 0.974 - (irradianceWm2 < 150 ? 0.025 : 0);
  const rawPower = ratedCapacityKw * (irradianceWm2 / 1000) * tempDerate * inverterEff;
  const powerKw = Math.max(0, Math.min(ratedCapacityKw, rawPower));

  return {
    powerKw: Number(powerKw.toFixed(2)),
    moduleTempC: Number(moduleTempC.toFixed(1)),
    efficiencyPct: Number((inverterEff * 100).toFixed(1)),
  };
}

/**
 * Computes realistic site load demand curve (kW) by hour of day.
 */
export function computeSiteLoadKw(ratedCapacityKw: number, hour: number): number {
  const baseLoad = ratedCapacityKw * 0.17;
  const morningPeak = Math.exp(-((hour - 9.5) ** 2) / 5.5) * ratedCapacityKw * 0.24;
  const eveningPeak = Math.exp(-((hour - 18.5) ** 2) / 7.0) * ratedCapacityKw * 0.32;
  return Number((baseLoad + morningPeak + eveningPeak).toFixed(2));
}

/**
 * Computes battery power flow, SOC behavior, backup runtime, and grid import/export balance.
 */
export function computeEnergyBalance(params: {
  solarKw: number;
  loadKw: number;
  currentSocPct: number;
  batteryCapacityKwh: number;
  maxChargeRateKw?: number;
  maxDischargeRateKw?: number;
}): {
  batteryPowerKw: number;
  gridExportKw: number;
  batteryMode: BatteryMode;
  estimatedBackupHours: number;
  storedEnergyKwh: number;
} {
  const { solarKw, loadKw, currentSocPct, batteryCapacityKwh } = params;
  const clampedSoc = Math.max(0, Math.min(100, currentSocPct));
  const maxChargeKw = params.maxChargeRateKw ?? batteryCapacityKwh * 0.45;
  const maxDischargeKw = params.maxDischargeRateKw ?? batteryCapacityKwh * 0.5;

  const netSolarKw = solarKw - loadKw;
  let batteryPowerKw = 0;
  let gridExportKw = 0;
  let batteryMode: BatteryMode = 'Standby';

  if (netSolarKw > 0.25) {
    if (clampedSoc >= 99.5) {
      batteryPowerKw = 0;
      gridExportKw = netSolarKw;
      batteryMode = 'Full';
    } else {
      // Taper charging above 88% SOC
      const taper = clampedSoc > 88 ? Math.max(0.2, (100 - clampedSoc) / 12) : 1;
      batteryPowerKw = Math.min(netSolarKw, maxChargeKw * taper);
      gridExportKw = netSolarKw - batteryPowerKw;
      batteryMode = 'Charging';
    }
  } else if (netSolarKw < -0.25) {
    const deficit = Math.abs(netSolarKw);
    if (clampedSoc > 10) {
      const discharge = Math.min(deficit, maxDischargeKw);
      batteryPowerKw = -discharge;
      gridExportKw = -(deficit - discharge); // negative means grid import
      batteryMode = 'Discharging';
    } else {
      batteryPowerKw = 0;
      gridExportKw = -deficit;
      batteryMode = 'Standby';
    }
  } else {
    batteryMode = clampedSoc >= 99.5 ? 'Full' : 'Standby';
  }

  const storedEnergyKwh = Number(((clampedSoc / 100) * batteryCapacityKwh).toFixed(1));
  const usableEnergyKwh = Math.max(0, ((clampedSoc - 10) / 100) * batteryCapacityKwh);
  const estimatedBackupHours =
    loadKw > 0.1 ? Number((usableEnergyKwh / loadKw).toFixed(1)) : 24;

  return {
    batteryPowerKw: Number(batteryPowerKw.toFixed(2)),
    gridExportKw: Number(gridExportKw.toFixed(2)),
    batteryMode,
    estimatedBackupHours,
    storedEnergyKwh,
  };
}

/**
 * Generates a full 24-hour deterministic series for a site and computes current snapshot + battery state.
 */
export function buildSiteLiveSimulation(params: {
  site: Site;
  hourOfDay: number; // e.g., 13.5
  cloudCoverPct: number;
  ambientTempC: number;
  initialMidnightSocPct?: number;
  cycleCount?: number;
  sohPercent?: number;
}): {
  hourlySeries: HourlyPoint[];
  snapshot: PowerFlowSnapshot;
  battery: BatteryTelemetry;
  carbon: CarbonMetrics;
} {
  const {
    site,
    hourOfDay,
    cloudCoverPct,
    ambientTempC,
    initialMidnightSocPct = 52,
    cycleCount = 418,
    sohPercent = 96.4,
  } = params;

  const hourlySeries: HourlyPoint[] = [];
  let runningSoc = initialMidnightSocPct;
  let cumulativeYieldToday = 0;
  let snapshotSocAtHour = initialMidnightSocPct;

  for (let h = 0; h < 24; h++) {
    const localAmbient = ambientTempC - 4 + Math.sin(((h - 7) / 24) * 2 * Math.PI) * 5;
    const irr = computeDiurnalIrradiance(h + 0.5, cloudCoverPct);
    const { powerKw: solarKw } = computeSolarPowerKw(site.capacityKw, irr, localAmbient);
    const loadKw = computeSiteLoadKw(site.capacityKw, h + 0.5);
    const balance = computeEnergyBalance({
      solarKw,
      loadKw,
      currentSocPct: runningSoc,
      batteryCapacityKwh: site.batteryCapacityKwh,
    });

    // Update SOC for 1 hour step with 95% round-trip efficiency
    const effFactor = balance.batteryPowerKw >= 0 ? 0.96 : 1 / 0.96;
    const deltaSocPct =
      site.batteryCapacityKwh > 0
        ? ((balance.batteryPowerKw * effFactor) / site.batteryCapacityKwh) * 100
        : 0;
    runningSoc = Math.max(10, Math.min(100, runningSoc + deltaSocPct));

    if (h < Math.floor(hourOfDay)) {
      cumulativeYieldToday += solarKw;
    } else if (h === Math.floor(hourOfDay)) {
      const frac = hourOfDay - Math.floor(hourOfDay);
      cumulativeYieldToday += solarKw * frac;
      snapshotSocAtHour = runningSoc;
    }

    const co2SavedKg = Number((solarKw * site.gridEmissionFactorKgPerKwh).toFixed(2));
    hourlySeries.push({
      hourLabel: `${String(h).padStart(2, '0')}:00`,
      hour: h,
      solarKw,
      loadKw,
      batterySocPct: Number(runningSoc.toFixed(1)),
      batteryFlowKw: balance.batteryPowerKw,
      gridExportKw: balance.gridExportKw,
      co2SavedKg,
      irradianceWm2: irr,
    });
  }

  const currentIrr = computeDiurnalIrradiance(hourOfDay, cloudCoverPct);
  const {
    powerKw: liveSolarKw,
    moduleTempC,
    efficiencyPct,
  } = computeSolarPowerKw(site.capacityKw, currentIrr, ambientTempC);
  const liveLoadKw = computeSiteLoadKw(site.capacityKw, hourOfDay);
  const liveBalance = computeEnergyBalance({
    solarKw: liveSolarKw,
    loadKw: liveLoadKw,
    currentSocPct: snapshotSocAtHour,
    batteryCapacityKwh: site.batteryCapacityKwh,
  });

  const nominalPackVoltage = 51.2 * 14; // ~716.8V high-voltage LFP rack
  const voltageDelta = (snapshotSocAtHour - 50) * 0.42 + (liveBalance.batteryPowerKw > 0 ? 6 : -4);
  const batteryVoltageV = Number((nominalPackVoltage + voltageDelta).toFixed(1));
  const batteryCurrentA = Number(((liveBalance.batteryPowerKw * 1000) / batteryVoltageV).toFixed(1));
  const cellTempC = Number(
    (24.5 + Math.abs(liveBalance.batteryPowerKw) / Math.max(1, site.batteryCapacityKwh) * 14).toFixed(1)
  );

  const battery: BatteryTelemetry = {
    socPercent: Number(snapshotSocAtHour.toFixed(1)),
    sohPercent,
    capacityKwh: site.batteryCapacityKwh,
    storedEnergyKwh: liveBalance.storedEnergyKwh,
    powerKw: liveBalance.batteryPowerKw,
    voltageV: batteryVoltageV,
    currentA: batteryCurrentA,
    cellTempC,
    cycleCount,
    mode: liveBalance.batteryMode,
    estimatedBackupHours: liveBalance.estimatedBackupHours,
  };

  const dailyYieldKwh = Number(cumulativeYieldToday.toFixed(1));
  const capacityFactorPct = Number(
    (site.capacityKw > 0 ? (liveSolarKw / site.capacityKw) * 100 : 0).toFixed(1)
  );

  const snapshot: PowerFlowSnapshot = {
    solarGenerationKw: liveSolarKw,
    loadDemandKw: liveLoadKw,
    batteryPowerKw: liveBalance.batteryPowerKw,
    gridExportKw: liveBalance.gridExportKw,
    irradianceWm2: currentIrr,
    ambientTempC: Number(ambientTempC.toFixed(1)),
    moduleTempC,
    inverterEfficiencyPct: efficiencyPct,
    dailyYieldKwh,
    capacityFactorPct,
  };

  // Scale monthly & lifetime carbon figures consistently from rated site capacity
  const monthlyEstimatedKwh = site.capacityKw * 4.9 * 30;
  const lifetimeEstimatedKwh = site.capacityKw * 4.7 * 365 * 2.4;
  const carbon = computeCarbonMetrics(
    dailyYieldKwh,
    monthlyEstimatedKwh,
    lifetimeEstimatedKwh,
    site.gridEmissionFactorKgPerKwh
  );

  return { hourlySeries, snapshot, battery, carbon };
}

/**
 * Pure carbon footprint reduction calculator.
 */
export function computeCarbonMetrics(
  dailyKwh: number,
  monthlyKwh: number,
  lifetimeKwh: number,
  emissionFactorKgPerKwh: number = CARBON_CONSTANTS.defaultGridEmissionKgPerKwh
): CarbonMetrics {
  const co2AvoidedTodayKg = Number((dailyKwh * emissionFactorKgPerKwh).toFixed(1));
  const co2AvoidedMonthKg = Number((monthlyKwh * emissionFactorKgPerKwh).toFixed(1));
  const lifetimeCo2Kg = lifetimeKwh * emissionFactorKgPerKwh;
  const co2AvoidedLifetimeTonnes = Number((lifetimeCo2Kg / 1000).toFixed(2));
  const equivalentTreesPlanted = Math.round(
    lifetimeCo2Kg / CARBON_CONSTANTS.kgCo2PerTreePerYear
  );
  const equivalentKmNotDriven = Math.round(
    co2AvoidedMonthKg / CARBON_CONSTANTS.kgCo2PerPassengerKm
  );
  const coalAvoidedKg = Math.round(monthlyKwh * CARBON_CONSTANTS.kgCoalPerKwh);
  const homesPoweredDaily = Number(
    (dailyKwh / CARBON_CONSTANTS.avgHomeDailyKwh).toFixed(1)
  );

  return {
    co2AvoidedTodayKg,
    co2AvoidedMonthKg,
    co2AvoidedLifetimeTonnes,
    equivalentTreesPlanted,
    equivalentKmNotDriven,
    coalAvoidedKg,
    homesPoweredDaily,
    emissionFactorKgPerKwh,
  };
}

/**
 * Validates incoming telemetry payload (implements FR-05, FR-06, TC-01..TC-04).
 */
export function validateTelemetryPayload(
  payload: TelemetryPayload,
  devices: Device[],
  existingReadings: Reading[]
): ValidationResult {
  const device = devices.find((d) => d.deviceId === payload.deviceId);
  if (!device || device.apiToken !== payload.apiToken) {
    return {
      valid: false,
      httpStatus: 401,
      code: 'UNAUTHORIZED_DEVICE',
      message: 'Unregistered device or invalid device API token. Packet rejected and security warning logged.',
    };
  }

  const parsedTime = Date.parse(payload.recordedAt);
  if (Number.isNaN(parsedTime)) {
    return {
      valid: false,
      httpStatus: 422,
      code: 'INVALID_TIMESTAMP',
      message: 'Malformed UTC timestamp in recorded_at field.',
    };
  }

  // Composite unique key (device_id, recorded_at) deduplication check (TC-04)
  const isDuplicate = existingReadings.some(
    (r) => r.deviceId === payload.deviceId && r.recordedAt === payload.recordedAt
  );
  if (isDuplicate) {
    return {
      valid: false,
      httpStatus: 200,
      code: 'DUPLICATE_IDEMPOTENT',
      message: `Duplicate telemetry row for (${payload.deviceId}, ${payload.recordedAt}) ignored idempotently.`,
    };
  }

  // Physical bounds checks (TC-03)
  const outOfRangeReasons: string[] = [];
  if (
    payload.voltage < TELEMETRY_BOUNDS.minVoltageV ||
    payload.voltage > TELEMETRY_BOUNDS.maxVoltageV
  ) {
    outOfRangeReasons.push(`voltage ${payload.voltage}V outside [0, 1500]V`);
  }
  if (
    payload.current < TELEMETRY_BOUNDS.minCurrentA ||
    payload.current > TELEMETRY_BOUNDS.maxCurrentA
  ) {
    outOfRangeReasons.push(`current ${payload.current}A outside [0, 600]A`);
  }
  if (
    payload.power < TELEMETRY_BOUNDS.minPowerKw ||
    payload.power > TELEMETRY_BOUNDS.maxPowerKw
  ) {
    outOfRangeReasons.push(`active power ${payload.power}kW cannot be negative or > 2000kW`);
  }
  if (payload.energy < TELEMETRY_BOUNDS.minEnergyKwh) {
    outOfRangeReasons.push(`cumulative energy ${payload.energy}kWh cannot be negative`);
  }
  if (
    payload.temperature < TELEMETRY_BOUNDS.minTempC ||
    payload.temperature > TELEMETRY_BOUNDS.maxTempC
  ) {
    outOfRangeReasons.push(`temperature ${payload.temperature}°C outside [-40, 110]°C`);
  }

  if (outOfRangeReasons.length > 0) {
    return {
      valid: false,
      httpStatus: 422,
      code: 'OUT_OF_RANGE',
      message: `Validation failed: ${outOfRangeReasons.join('; ')}.`,
    };
  }

  return {
    valid: true,
    httpStatus: 201,
    code: 'ACCEPTED',
    message: `HTTP 201 Created: Reading committed for ${device.serialNo}.`,
  };
}

/**
 * Evaluates automated alert thresholds for an accepted reading (FR-09, TC-06).
 */
export function evaluateReadingAlerts(
  reading: Reading,
  device: Device,
  options: { isPeakDaylight?: boolean } = {}
): Omit<Alert, 'alertId'> | null {
  const { isPeakDaylight = true } = options;

  if (reading.temperature >= 68) {
    return {
      deviceId: device.deviceId,
      siteId: device.siteId,
      acknowledgedBy: null,
      acknowledgedByName: null,
      alertType: 'Thermal Threshold Exceeded',
      message: `${device.serialNo} reported ${reading.temperature.toFixed(1)}°C, exceeding the 68°C safe operating limit.`,
      severity: 'Critical',
      createdAt: reading.recordedAt,
      acknowledgedAt: null,
      status: 'OPEN',
    };
  }

  if (
    device.deviceType === 'PV String Inverter' &&
    isPeakDaylight &&
    device.ratedPowerKw > 0 &&
    reading.power < device.ratedPowerKw * 0.2
  ) {
    const pct = ((reading.power / device.ratedPowerKw) * 100).toFixed(1);
    return {
      deviceId: device.deviceId,
      siteId: device.siteId,
      acknowledgedBy: null,
      acknowledgedByName: null,
      alertType: 'Low-Output Degradation',
      message: `${device.serialNo} output dropped to ${reading.power.toFixed(1)} kW (${pct}% of ${device.ratedPowerKw} kW rated capacity) during peak irradiance.`,
      severity: 'Warning',
      createdAt: reading.recordedAt,
      acknowledgedAt: null,
      status: 'OPEN',
    };
  }

  return null;
}

/**
 * Role-Based Access Control matrix (FR-02, TC-08).
 */
export interface RolePermissions {
  canManageUsersAndSites: boolean;
  canRegisterDevices: boolean;
  canAcknowledgeAlerts: boolean;
  canLogMaintenance: boolean;
  canGenerateReports: boolean;
  canRunTelemetryTest: boolean;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case 'Administrator':
      return {
        canManageUsersAndSites: true,
        canRegisterDevices: true,
        canAcknowledgeAlerts: true,
        canLogMaintenance: true,
        canGenerateReports: true,
        canRunTelemetryTest: true,
      };
    case 'Plant Operator':
      return {
        canManageUsersAndSites: false,
        canRegisterDevices: false,
        canAcknowledgeAlerts: true,
        canLogMaintenance: false,
        canGenerateReports: true,
        canRunTelemetryTest: true,
      };
    case 'Technician':
      return {
        canManageUsersAndSites: false,
        canRegisterDevices: false,
        canAcknowledgeAlerts: true,
        canLogMaintenance: true,
        canGenerateReports: false,
        canRunTelemetryTest: true,
      };
  }
}

/**
 * Computes a site-wise period energy & carbon report from historical daily data (FR-11, TC-09).
 */
export function buildEnergyReport(params: {
  site: Site;
  dailyData: HistoricalDayPoint[];
  periodStart: string;
  periodEnd: string;
  generatedByUserId: string;
  generatedByName: string;
}): EnergyReport {
  const { site, dailyData, periodStart, periodEnd, generatedByUserId, generatedByName } = params;

  const filtered = dailyData.filter(
    (d) => d.date >= periodStart && d.date <= periodEnd
  );
  const rows = filtered.length > 0 ? filtered : dailyData;

  const energyTotalKwh = Number(
    rows.reduce((sum, d) => sum + d.solarKwh, 0).toFixed(1)
  );
  const totalHours = Math.max(1, rows.length * 24);
  const averagePowerKw = Number((energyTotalKwh / totalHours).toFixed(2));
  const peakPowerKw = Number(
    Math.min(
      site.capacityKw,
      Math.max(...rows.map((d) => d.solarKwh / 5.2), 0)
    ).toFixed(1)
  );
  const co2AvoidedKg = Number(
    (energyTotalKwh * site.gridEmissionFactorKgPerKwh).toFixed(1)
  );
  const batteryThroughputKwh = Number(
    rows.reduce((sum, d) => sum + d.batteryDischargedKwh, 0).toFixed(1)
  );

  return {
    reportId: `RPT-${Date.now().toString().slice(-6)}`,
    siteId: site.siteId,
    siteName: site.siteName,
    generatedBy: generatedByUserId,
    generatedByName,
    periodStart,
    periodEnd,
    energyTotalKwh,
    averagePowerKw,
    peakPowerKw,
    co2AvoidedKg,
    batteryThroughputKwh,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Formats EnergyReport list into CSV for download.
 */
export function formatReportsCsv(reports: EnergyReport[]): string {
  const header = [
    'Report ID',
    'Site Name',
    'Period Start',
    'Period End',
    'Total Energy (kWh)',
    'Average Power (kW)',
    'Peak Power (kW)',
    'CO2 Avoided (kg)',
    'Battery Throughput (kWh)',
    'Generated By',
    'Generated At (UTC)',
  ].join(',');

  const lines = reports.map((r) =>
    [
      r.reportId,
      `"${r.siteName.replace(/"/g, '""')}"`,
      r.periodStart,
      r.periodEnd,
      r.energyTotalKwh.toFixed(1),
      r.averagePowerKw.toFixed(2),
      r.peakPowerKw.toFixed(1),
      r.co2AvoidedKg.toFixed(1),
      r.batteryThroughputKwh.toFixed(1),
      `"${r.generatedByName.replace(/"/g, '""')}"`,
      r.generatedAt,
    ].join(',')
  );

  return [header, ...lines].join('\n');
}
