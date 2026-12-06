import type { BatteryTelemetry, PowerFlowSnapshot } from '../types/solar';

interface PowerFlowDiagramProps {
  snapshot: PowerFlowSnapshot;
  battery: BatteryTelemetry;
  siteName: string;
}

export function PowerFlowDiagram({
  snapshot,
  battery,
  siteName,
}: PowerFlowDiagramProps) {
  const solarActive = snapshot.solarGenerationKw > 0.2;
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
      className="bg-[#141416] border border-[#f2f2f2]/10 p-6 flex flex-col justify-between h-full"
    >
      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#f2f2f2]/10">
        <div>
          <h2 className="text-base font-bold text-[#f2f2f2] tracking-[-0.02em]">
            Live Energy Flow
          </h2>
          <p className="text-xs text-[#f2f2f2]/60 mt-1">
            {siteName} · {snapshot.inverterEfficiencyPct > 0 ? `${snapshot.inverterEfficiencyPct}% inverter efficiency` : 'Night standby'}
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#d4ff00] whitespace-nowrap shrink-0">
          {snapshot.irradianceWm2.toFixed(0)} W/m²
        </span>
      </div>

      <div className="my-4 flex items-center justify-center">
        <svg
          viewBox="0 0 436 270"
          className="w-full max-w-[436px] h-auto"
          role="img"
          aria-label={`Solar generating ${snapshot.solarGenerationKw} kW, Battery ${battery.mode} at ${Math.abs(battery.powerKw)} kW, Site load ${snapshot.loadDemandKw} kW, Grid ${gridLabel} ${Math.abs(snapshot.gridExportKw)} kW`}
        >
          {/* Connection Paths */}
          <path
            d="M 218 66 L 218 112"
            fill="none"
            stroke={solarActive ? '#d4ff00' : 'rgba(242,242,242,0.18)'}
            strokeWidth={solarActive ? 2.5 : 1.5}
            className={solarActive ? 'animate-energy-flow' : ''}
          />

          <path
            d="M 268 136 L 312 136"
            fill="none"
            stroke="#38bdf8"
            strokeWidth={2.5}
            className="animate-energy-flow"
          />

          <path
            d={
              batteryDischarging
                ? 'M 106 204 L 106 152 L 168 152'
                : 'M 168 152 L 106 152 L 106 204'
            }
            fill="none"
            stroke={
              batteryCharging
                ? '#22c55e'
                : batteryDischarging
                  ? '#f59e0b'
                  : 'rgba(242,242,242,0.18)'
            }
            strokeWidth={batteryCharging || batteryDischarging ? 2.5 : 1.5}
            className={
              batteryCharging || batteryDischarging ? 'animate-energy-flow' : ''
            }
          />

          <path
            d={
              gridImporting
                ? 'M 330 204 L 330 152 L 268 152'
                : 'M 268 152 L 330 152 L 330 204'
            }
            fill="none"
            stroke={
              gridExporting
                ? '#d4ff00'
                : gridImporting
                  ? '#ff4444'
                  : 'rgba(242,242,242,0.18)'
            }
            strokeWidth={gridExporting || gridImporting ? 2.5 : 1.5}
            className={
              gridExporting || gridImporting ? 'animate-energy-flow' : ''
            }
          />

          {/* Top Node: Solar PV Array */}
          <g transform="translate(136, 10)">
            <rect
              width="164"
              height="56"
              rx="4"
              fill="#1a1a1c"
              stroke="#d4ff00"
              strokeWidth="1.25"
            />
            <text
              x="82"
              y="21"
              textAnchor="middle"
              className="fill-[#d4ff00] font-mono text-[9.5px] uppercase tracking-wider"
            >
              Solar PV Array
            </text>
            <text
              x="82"
              y="43"
              textAnchor="middle"
              className="fill-[#f2f2f2] font-mono text-[15px] font-bold"
            >
              {snapshot.solarGenerationKw.toFixed(1)} kW
            </text>
          </g>

          {/* Center Node: Hybrid Inverter */}
          <g transform="translate(168, 112)">
            <rect
              width="100"
              height="52"
              rx="4"
              fill="#0c0c0e"
              stroke="rgba(242,242,242,0.28)"
              strokeWidth="1.2"
            />
            <text
              x="50"
              y="22"
              textAnchor="middle"
              className="fill-[#f2f2f2]/60 font-mono text-[9px] uppercase"
            >
              Inverter Bus
            </text>
            <text
              x="50"
              y="40"
              textAnchor="middle"
              className="fill-[#f2f2f2] font-mono text-[12px] font-bold"
            >
              {snapshot.moduleTempC.toFixed(1)}°C PV
            </text>
          </g>

          {/* Right Node: Site Load */}
          <g transform="translate(312, 108)">
            <rect
              width="106"
              height="56"
              rx="4"
              fill="#1a1a1c"
              stroke="#38bdf8"
              strokeWidth="1.2"
            />
            <text
              x="53"
              y="21"
              textAnchor="middle"
              className="fill-[#38bdf8] font-mono text-[9.5px] uppercase"
            >
              Site Load
            </text>
            <text
              x="53"
              y="43"
              textAnchor="middle"
              className="fill-[#f2f2f2] font-mono text-[14px] font-bold"
            >
              {snapshot.loadDemandKw.toFixed(1)} kW
            </text>
          </g>

          {/* Bottom Left Node: LFP Battery Bank */}
          <g transform="translate(18, 204)">
            <rect
              width="176"
              height="58"
              rx="4"
              fill="#1a1a1c"
              stroke={batteryDischarging ? '#f59e0b' : '#22c55e'}
              strokeWidth="1.2"
            />
            <text
              x="88"
              y="21"
              textAnchor="middle"
              className={
                batteryDischarging
                  ? 'fill-[#f59e0b] font-mono text-[9.5px] uppercase'
                  : 'fill-[#22c55e] font-mono text-[9.5px] uppercase'
              }
            >
              Battery · {battery.socPercent.toFixed(0)}% · {battery.mode}
            </text>
            <text
              x="88"
              y="44"
              textAnchor="middle"
              className="fill-[#f2f2f2] font-mono text-[14px] font-bold"
            >
              {battery.powerKw >= 0 ? '+' : ''}
              {battery.powerKw.toFixed(1)} kW
            </text>
          </g>

          {/* Bottom Right Node: Utility Grid */}
          <g transform="translate(242, 204)">
            <rect
              width="176"
              height="58"
              rx="4"
              fill="#1a1a1c"
              stroke={gridImporting ? '#ff4444' : 'rgba(212,255,0,0.65)'}
              strokeWidth="1.2"
            />
            <text
              x="88"
              y="21"
              textAnchor="middle"
              className={
                gridImporting
                  ? 'fill-[#ff4444] font-mono text-[9.5px] uppercase'
                  : 'fill-[#d4ff00] font-mono text-[9.5px] uppercase'
              }
            >
              Utility Grid · {gridLabel}
            </text>
            <text
              x="88"
              y="44"
              textAnchor="middle"
              className="fill-[#f2f2f2] font-mono text-[14px] font-bold"
            >
              {snapshot.gridExportKw >= 0 ? '+' : ''}
              {snapshot.gridExportKw.toFixed(1)} kW
            </text>
          </g>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#f2f2f2]/10 text-xs">
        <div>
          <span className="label-mono block">Self-Use</span>
          <span className="font-mono font-bold tabular-nums text-[#f2f2f2] mt-1 block">
            {snapshot.solarGenerationKw > 0
              ? `${Math.min(
                  100,
                  Math.round(
                    ((snapshot.solarGenerationKw - Math.max(0, snapshot.gridExportKw)) /
                      snapshot.solarGenerationKw) *
                      100
                  )
                )}%`
              : '0%'}
          </span>
        </div>
        <div>
          <span className="label-mono block">Ambient</span>
          <span className="font-mono font-bold tabular-nums text-[#f2f2f2] mt-1 block">
            {snapshot.ambientTempC.toFixed(1)} °C
          </span>
        </div>
        <div className="text-right">
          <span className="label-mono block">Cap Factor</span>
          <span className="font-mono font-bold tabular-nums text-[#d4ff00] mt-1 block">
            {snapshot.capacityFactorPct.toFixed(1)}%
          </span>
        </div>
      </div>
    </section>
  );
}
