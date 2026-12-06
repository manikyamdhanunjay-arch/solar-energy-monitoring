import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEnergyReport,
  buildSiteLiveSimulation,
  computeCarbonMetrics,
  computeDiurnalIrradiance,
  computeEnergyBalance,
  computeSolarPowerKw,
  evaluateReadingAlerts,
  formatReportsCsv,
  getRolePermissions,
  validateTelemetryPayload,
} from './solarEngine';
import {
  generateHistoricalDailyData,
  SEED_DEVICES,
  SEED_READINGS,
  SEED_SITES,
} from './seedData';

test('diurnal irradiance returns zero at night and peaks near solar noon', () => {
  assert.equal(computeDiurnalIrradiance(3, 10), 0);
  assert.equal(computeDiurnalIrradiance(22, 10), 0);
  const noonClear = computeDiurnalIrradiance(12.5, 0);
  const noonCloudy = computeDiurnalIrradiance(12.5, 70);
  assert.ok(noonClear > 950, `Expected clear noon irradiance > 950, got ${noonClear}`);
  assert.ok(noonCloudy < noonClear, 'Cloud cover must reduce irradiance');
});

test('solar power computation respects rated capacity and thermal derating', () => {
  const cool = computeSolarPowerKw(250, 950, 18);
  const hot = computeSolarPowerKw(250, 950, 44);
  assert.ok(cool.powerKw > 0 && cool.powerKw <= 250);
  assert.ok(hot.powerKw < cool.powerKw, 'Higher ambient temperature should derate PV output');
  assert.equal(computeSolarPowerKw(250, 0, 22).powerKw, 0);
});

test('battery energy balance charges on surplus and discharges on deficit', () => {
  const surplus = computeEnergyBalance({
    solarKw: 180,
    loadKw: 80,
    currentSocPct: 60,
    batteryCapacityKwh: 400,
  });
  assert.equal(surplus.batteryMode, 'Charging');
  assert.ok(surplus.batteryPowerKw > 0);
  assert.ok(surplus.gridExportKw >= 0);

  const deficit = computeEnergyBalance({
    solarKw: 10,
    loadKw: 90,
    currentSocPct: 70,
    batteryCapacityKwh: 400,
  });
  assert.equal(deficit.batteryMode, 'Discharging');
  assert.ok(deficit.batteryPowerKw < 0);
  assert.ok(deficit.estimatedBackupHours > 2);
});

test('carbon metrics compute accurate CO2 avoided and equivalencies', () => {
  const carbon = computeCarbonMetrics(1000, 30000, 1000000, 0.417);
  assert.equal(carbon.co2AvoidedTodayKg, 417);
  assert.equal(carbon.co2AvoidedMonthKg, 12510);
  assert.equal(carbon.co2AvoidedLifetimeTonnes, 417);
  assert.ok(carbon.equivalentTreesPlanted > 19000);
  assert.ok(carbon.equivalentKmNotDriven > 60000);
});

test('TC-01..TC-04 telemetry ingestion validates token, physical bounds, and deduplication', () => {
  const validDevice = SEED_DEVICES[0];

  // TC-01: Valid telemetry
  const ok = validateTelemetryPayload(
    {
      deviceId: validDevice.deviceId,
      apiToken: validDevice.apiToken,
      voltage: 695,
      current: 140,
      power: 97.3,
      energy: 650.2,
      temperature: 45,
      recordedAt: '2026-12-06T12:20:00Z',
    },
    SEED_DEVICES,
    SEED_READINGS
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.httpStatus, 201);

  // TC-02: Invalid device token
  const unauthorized = validateTelemetryPayload(
    {
      deviceId: validDevice.deviceId,
      apiToken: 'bad_token',
      voltage: 695,
      current: 140,
      power: 97.3,
      energy: 650.2,
      temperature: 45,
      recordedAt: '2026-12-06T12:25:00Z',
    },
    SEED_DEVICES,
    SEED_READINGS
  );
  assert.equal(unauthorized.valid, false);
  assert.equal(unauthorized.httpStatus, 401);

  // TC-03: Out-of-range negative power & excessive voltage
  const outOfRange = validateTelemetryPayload(
    {
      deviceId: validDevice.deviceId,
      apiToken: validDevice.apiToken,
      voltage: 2200,
      current: 140,
      power: -12,
      energy: 650.2,
      temperature: 45,
      recordedAt: '2026-12-06T12:25:00Z',
    },
    SEED_DEVICES,
    SEED_READINGS
  );
  assert.equal(outOfRange.valid, false);
  assert.equal(outOfRange.httpStatus, 422);

  // TC-04: Duplicate (device_id, recorded_at)
  const existing = SEED_READINGS[0];
  const duplicate = validateTelemetryPayload(
    {
      deviceId: existing.deviceId,
      apiToken: validDevice.apiToken,
      voltage: existing.voltage,
      current: existing.current,
      power: existing.power,
      energy: existing.energy,
      temperature: existing.temperature,
      recordedAt: existing.recordedAt,
    },
    SEED_DEVICES,
    SEED_READINGS
  );
  assert.equal(duplicate.valid, false);
  assert.equal(duplicate.code, 'DUPLICATE_IDEMPOTENT');
});

test('TC-06 alert engine raises low-output warning during peak daylight', () => {
  const inverter = SEED_DEVICES[0]; // 125 kW rated
  const alert = evaluateReadingAlerts(
    {
      readingId: 'RD-LOW',
      deviceId: inverter.deviceId,
      voltage: 620,
      current: 25,
      power: 15.5, // < 20% of 125kW (25kW)
      energy: 660,
      temperature: 42,
      recordedAt: '2026-12-06T12:30:00Z',
    },
    inverter,
    { isPeakDaylight: true }
  );
  assert.ok(alert !== null);
  assert.equal(alert?.status, 'OPEN');
  assert.equal(alert?.severity, 'Warning');
});

test('TC-08 RBAC permissions restrict site/device registration to Administrator', () => {
  assert.equal(getRolePermissions('Administrator').canRegisterDevices, true);
  assert.equal(getRolePermissions('Plant Operator').canRegisterDevices, false);
  assert.equal(getRolePermissions('Technician').canRegisterDevices, false);
  assert.equal(getRolePermissions('Technician').canLogMaintenance, true);
  assert.equal(getRolePermissions('Plant Operator').canGenerateReports, true);
});

test('TC-09 energy report generation calculates totals and exports valid CSV', () => {
  const site = SEED_SITES[0];
  const daily = generateHistoricalDailyData(site);
  const report = buildEnergyReport({
    site,
    dailyData: daily,
    periodStart: daily[0].date,
    periodEnd: daily[daily.length - 1].date,
    generatedByUserId: 'USR-01',
    generatedByName: 'Elena Rostova',
  });
  assert.ok(report.energyTotalKwh > 10000);
  assert.ok(report.co2AvoidedKg > 4000);
  const csv = formatReportsCsv([report]);
  assert.ok(csv.includes('Total Energy (kWh)'));
  assert.ok(csv.includes(site.siteName));
});

test('live site simulation produces coherent 24-hour series and telemetry snapshot', () => {
  const sim = buildSiteLiveSimulation({
    site: SEED_SITES[0],
    hourOfDay: 13.0,
    cloudCoverPct: 12,
    ambientTempC: 29,
  });
  assert.equal(sim.hourlySeries.length, 24);
  assert.ok(sim.snapshot.solarGenerationKw > 120);
  assert.ok(sim.battery.socPercent >= 10 && sim.battery.socPercent <= 100);
  assert.ok(sim.carbon.co2AvoidedTodayKg > 0);
});
