# HelioGrid — Solar Energy Monitoring System

**HelioGrid** is a real-time Solar Energy Monitoring System web application that visualizes photovoltaic (PV) power generation, LFP battery storage telemetry, live energy flow, and carbon footprint reduction across multi-site solar installations.

## Features

- **Live Power Generation & Energy Flow**
  - Real-time active PV generation (`kW`), daily energy yield (`kWh`), solar irradiance (`W/m²`), module temperature (`°C`), and inverter efficiency.
  - Interactive 24-hour power generation, site load, and battery SOC curve alongside a live SVG energy flow schematic connecting Solar PV, Hybrid Inverter, Battery Bank, Site Load, and Utility Grid.
  - Interactive diurnal simulation controls for scrubbing time of day, cloud cover percentage, and toggling live telemetry streaming.
- **Battery Storage Status**
  - Radial State of Charge (`SOC %`) instrument with usable reserve floor indicator.
  - Real-time charge/discharge rate (`kW`), DC bus voltage (`V`) & current (`A`), rack cell temperature (`°C`), state of health (`SOH %`), cycle count, and estimated backup autonomy (`hrs`).
- **Carbon Footprint Reduction**
  - Live daily (`kg CO₂`), 30-day (`tonnes CO₂`), and lifetime cumulative carbon reductions calculated from each site's regional grid emission factor (`kg CO₂/kWh`).
  - Hourly CO₂ offset chart and environmental equivalencies (mature trees planted, passenger vehicle km avoided, coal offset, and average homes powered).
- **Historical Performance Analytics**
  - Switchable 7-day, 14-day, 30-day, and 12-month generation, consumption, battery throughput, performance ratio (`% PR`), and carbon offset charts plus a structured daily ledger.
- **Multi-Site & Field Device Registry + Telemetry Validator**
  - Manage multiple solar plant sites, string inverters, LFP battery banks, smart meters, and environmental sensors.
  - Built-in IoT gateway telemetry ingestion simulator validating device API tokens (`HTTP 401`), physical electrical/thermal bounds (`HTTP 422`), composite `(device_id, recorded_at)` deduplication, and automated low-output threshold alerting.
- **Role-Based Access Control (RBAC), Alerts & Maintenance**
  - Switch between **Administrator**, **Plant Operator**, and **Technician** roles with enforced capability permissions.
  - Filter and acknowledge active alerts with operator audit trails, and record field maintenance interventions.
- **Energy & Carbon Summary Reports**
  - Generate site-wise, period-wise summary reports persisted in browser storage, export archived reports to CSV, and access the project architecture specification PDF.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Data Visualization:** Recharts, Custom SVG Telemetry Schematics, Lucide Icons
- **Testing:** Node.js built-in test runner (`node:test`) with `tsx`

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation & Local Development

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev
```

### Running Unit Tests

```bash
npx tsx --test src/lib/solarEngine.test.ts
```

### Production Build & Type Check

```bash
npm run lint
npm run build
```

## Project Structure

```text
├── index.html                          # Entry HTML & font configuration
├── public/assets/aistudio/             # Software Engineering Project Report PDF
└── src/
    ├── App.tsx                         # Main workspace shell, navigation & state persistence
    ├── index.css                       # Global styles & dark telemetry theme tokens
    ├── types/solar.ts                  # Normalized domain entity & telemetry TypeScript types
    ├── lib/
    │   ├── solarEngine.ts              # Pure PV, battery, carbon, validation, alert & report logic
    │   ├── solarEngine.test.ts         # Deterministic unit tests covering core rules & test cases
    │   └── seedData.ts                 # Multi-site seed data & historical datasets
    └── components/
        ├── LiveOverview.tsx            # Live KPIs, simulator controls & 24-hour curves
        ├── PowerFlowDiagram.tsx        # Real-time SVG energy flow schematic
        ├── BatteryStatusPanel.tsx      # LFP battery SOC gauge & electrical telemetry
        ├── CarbonFootprintPanel.tsx    # Carbon reduction metrics & hourly offset chart
        ├── HistoricalAnalytics.tsx     # Daily/monthly analytics charts & ledger
        ├── DevicesSitesView.tsx        # Site/device registry & telemetry ingestion simulator
        ├── AlertsMaintenanceView.tsx   # Alert acknowledgement queue & maintenance logbook
        └── ReportsView.tsx             # Energy/carbon report generator & CSV export
```

## License

Apache-2.0
