import { useReducedMotion } from 'motion/react';
import type { BatteryTelemetry, PowerFlowSnapshot, Site } from '../types/solar';

interface PowerFlowDiagramProps {
  snapshot: PowerFlowSnapshot;
  battery: BatteryTelemetry;
  site: Site;
}

export function PowerFlowDiagram({
  snapshot,
  battery,
  site,
}: PowerFlowDiagramProps) {
  const prefersReduced = useReducedMotion();
  const solarActive = snapshot.solarGenerationKw > 0.5;
  const batteryCharging = battery.powerKw > 0.2;
  const batteryDischarging = battery.powerKw < -0.2;
  const gridExporting = snapshot.gridExportKw > 0.2;
  const gridImporting = snapshot.gridExportKw < -0.2;

  const gridLabel = gridExporting
    ? 'Exporting'
    : gridImporting
      ? 'Importing'
      : 'Balanced';

  return (
    <section
      aria-label="Live energy flow schematic"
      className="surface-card p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-[17px] font-bold text-[#0F172A] tracking-[-0.02em]">
            Live Energy Flow
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {site.siteName} · {snapshot.inverterEfficiencyPct.toFixed(1)}% inverter efficiency
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-[#D97706] tabular-nums">
          {snapshot.irradianceWm2.toFixed(0)} W/m²
        </span>
      </div>

      {/* Crisp Daylight Architectural Energy Schematic with Animated Energy Particles */}
      <div className="w-full py-1">
        <svg
          viewBox="0 0 560 284"
          className="w-full h-auto"
          role="img"
          aria-label={`Solar generating ${snapshot.solarGenerationKw} kW, Battery ${battery.mode} at ${Math.abs(battery.powerKw)} kW, Site load ${snapshot.loadDemandKw} kW, Grid ${gridLabel} ${Math.abs(snapshot.gridExportKw)} kW`}
        >
          {/* Base rail tracks */}
          <path d="M 280 78 L 280 116" fill="none" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 336 146 L 406 146" fill="none" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 224 156 L 146 156 L 146 212" fill="none" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 336 156 L 414 156 L 414 212" fill="none" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Active animated flow dashes */}
          <path
            id="pf-solar"
            d="M 280 78 L 280 116"
            fill="none"
            stroke={solarActive ? '#D97706' : 'transparent'}
            strokeWidth="2.5"
            strokeDasharray="6 6"
            className={solarActive ? 'animate-energy-flow' : ''}
          />
          <path
            id="pf-load"
            d="M 336 146 L 406 146"
            fill="none"
            stroke="#007AFF"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            className="animate-energy-flow"
          />
          <path
            id="pf-battery"
            d="M 224 156 L 146 156 L 146 212"
            fill="none"
            stroke={
              batteryCharging
                ? '#10B981'
                : batteryDischarging
                  ? '#F59E0B'
                  : 'transparent'
            }
            strokeWidth="2.5"
            strokeDasharray="6 6"
            className={
              batteryCharging
                ? 'animate-energy-flow'
                : batteryDischarging
                  ? 'animate-energy-flow-reverse'
                  : ''
            }
          />
          <path
            id="pf-grid"
            d="M 336 156 L 414 156 L 414 212"
            fill="none"
            stroke={
              gridExporting
                ? '#059669'
                : gridImporting
                  ? '#E11D48'
                  : 'transparent'
            }
            strokeWidth="2.5"
            strokeDasharray="6 6"
            className={
              gridExporting
                ? 'animate-energy-flow'
                : gridImporting
                  ? 'animate-energy-flow-reverse'
                  : ''
            }
          />

          {/* Travelling luminous energy pulse dots along active conductors */}
          {!prefersReduced && (
            <>
              {solarActive && (
                <circle r="3.8" fill="#F59E0B">
                  <animateMotion dur="1.3s" repeatCount="indefinite" path="M 280 78 L 280 116" />
                </circle>
              )}
              <circle r="3.5" fill="#007AFF">
                <animateMotion dur="1.5s" repeatCount="indefinite" path="M 336 146 L 406 146" />
              </circle>
              {(batteryCharging || batteryDischarging) && (
                <circle r="3.5" fill={batteryCharging ? '#10B981' : '#F59E0B'}>
                  <animateMotion
                    dur="1.7s"
                    repeatCount="indefinite"
                    path={
                      batteryCharging
                        ? 'M 224 156 L 146 156 L 146 212'
                        : 'M 146 212 L 146 156 L 224 156'
                    }
                  />
                </circle>
              )}
              {(gridExporting || gridImporting) && (
                <circle r="3.5" fill={gridExporting ? '#059669' : '#E11D48'}>
                  <animateMotion
                    dur="1.8s"
                    repeatCount="indefinite"
                    path={
                      gridExporting
                        ? 'M 336 156 L 414 156 L 414 212'
                        : 'M 414 212 L 414 156 L 336 156'
                    }
                  />
                </circle>
              )}
            </>
          )}

          {/* Node 1: Solar PV Array (Top Center) */}
          <g transform="translate(182, 16)">
            <rect
              width="196"
              height="62"
              rx="14"
              fill="#FFFBEB"
              stroke={solarActive ? '#F59E0B' : '#CBD5E1'}
              strokeWidth="1.5"
            />
            <text
              x="98"
              y="24"
              textAnchor="middle"
              fill="#B45309"
              fontSize="10"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.06em"
            >
              SOLAR PV ARRAY
            </text>
            <text
              x="98"
              y="47"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="16"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {snapshot.solarGenerationKw.toFixed(1)} kW
            </text>
          </g>

          {/* Node 2: Hybrid Inverter Hub (Center) */}
          <g transform="translate(224, 116)">
            <rect
              width="112"
              height="62"
              rx="14"
              fill="#0F172A"
              stroke="#1E293B"
              strokeWidth="1.5"
            />
            <text
              x="56"
              y="26"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="9.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.06em"
            >
              INVERTER BUS
            </text>
            <text
              x="56"
              y="45"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {snapshot.moduleTempC.toFixed(1)}°C PV
            </text>
          </g>

          {/* Node 3: Site Load (Right Center) */}
          <g transform="translate(406, 116)">
            <rect
              width="138"
              height="62"
              rx="14"
              fill="#EFF6FF"
              stroke="#60A5FA"
              strokeWidth="1.5"
            />
            <text
              x="69"
              y="25"
              textAnchor="middle"
              fill="#007AFF"
              fontSize="10"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.06em"
            >
              SITE LOAD
            </text>
            <text
              x="69"
              y="47"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="15.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {snapshot.loadDemandKw.toFixed(1)} kW
            </text>
          </g>

          {/* Node 4: LFP Battery Bank (Bottom Left) */}
          <g transform="translate(36, 212)">
            <rect
              width="216"
              height="60"
              rx="14"
              fill="#ECFDF5"
              stroke={
                batteryCharging
                  ? '#10B981'
                  : batteryDischarging
                    ? '#F59E0B'
                    : '#CBD5E1'
              }
              strokeWidth="1.5"
            />
            <text
              x="108"
              y="23"
              textAnchor="middle"
              fill={batteryDischarging ? '#B45309' : '#047857'}
              fontSize="9.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.05em"
            >
              BATTERY · {battery.socPercent.toFixed(0)}% · {battery.mode.toUpperCase()}
            </text>
            <text
              x="108"
              y="45"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="15"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {battery.powerKw >= 0 ? `+${battery.powerKw.toFixed(1)}` : battery.powerKw.toFixed(1)} kW
            </text>
          </g>

          {/* Node 5: Utility Grid (Bottom Right) */}
          <g transform="translate(308, 212)">
            <rect
              width="216"
              height="60"
              rx="14"
              fill={gridImporting ? '#FFF1F2' : '#F8FAFC'}
              stroke={
                gridExporting
                  ? '#10B981'
                  : gridImporting
                    ? '#FB7185'
                    : '#CBD5E1'
              }
              strokeWidth="1.5"
            />
            <text
              x="108"
              y="23"
              textAnchor="middle"
              fill={
                gridExporting
                  ? '#047857'
                  : gridImporting
                    ? '#BE123C'
                    : '#64748B'
              }
              fontSize="9.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.05em"
            >
              UTILITY GRID · {gridLabel.toUpperCase()}
            </text>
            <text
              x="108"
              y="45"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="15"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {snapshot.gridExportKw >= 0
                ? `+${snapshot.gridExportKw.toFixed(1)}`
                : snapshot.gridExportKw.toFixed(1)}{' '}
              kW
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Metric Strip */}
      <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
        <div>
          <span className="label-kicker block">Self-Use</span>
          <span className="font-mono font-bold text-[#0F172A] tabular-nums mt-1 block">
            {snapshot.solarGenerationKw > 0
              ? `${Math.min(100, Math.round(((snapshot.loadDemandKw + Math.max(0, battery.powerKw)) / snapshot.solarGenerationKw) * 100))}%`
              : '0%'}
          </span>
        </div>
        <div>
          <span className="label-kicker block">Ambient</span>
          <span className="font-mono font-bold text-[#0F172A] tabular-nums mt-1 block">
            {snapshot.ambientTempC.toFixed(1)} °C
          </span>
        </div>
        <div className="text-right">
          <span className="label-kicker block">Cap Factor</span>
          <span className="font-mono font-bold text-[#007AFF] tabular-nums mt-1 block">
            {snapshot.capacityFactorPct.toFixed(1)}%
          </span>
        </div>
      </div>
    </section>
  );
}
