# Untimely

![Untimely panel with two series, a reset and the tooltip](https://raw.githubusercontent.com/factrylabs/untimely-grafana-panel/master/src/img/screenshot.png)

## Introduction
The Untimely Grafana plugin is a panel that facilitates working with distances on the x-axis (or anything else that isn't time).

You add queries to your visualization, then select the query that represents the x-axis. The different series will then be interlinked
based on their timestamps.

## Features

- Resets: whenever the x-axis value resets, dropping below a previous value, the graph values keep going
- Legend: the panel has a simple legend, similar looking to the default Grafana legend
- Tooltip: the panel has a simple tooltip, supporting multiple series, similar to the default Grafana tooltip
- Offset: when the x-values have a certain offset, you can define this

## Requirements
Grafana 11.6.0 or newer. For Grafana 8 to 10, use v0.3.1.

## Installation
To install the plugin:

- Download the zip from the [latest release](https://github.com/factrylabs/untimely-grafana-panel/releases/latest)
- Unzip it into the Grafana plugin directory (`/var/lib/grafana/plugins` by default)
- Restart the Grafana server (`sudo systemctl restart grafana-server`)

## Usage and tips
- Use the decimal formatting to choose how many decimals should be in the ticks and on the tooltip
- When you have resets, choose the 'max' selector for your x-axis series and the 'min' selector for the other series
- A little downwards arrow next to a value denotes that there is a reset
- Use fill (none) to fill up missing values for the group by

## Development
Use the Node version in `.nvmrc` and pnpm (the version is pinned in `package.json`).

Install dependencies:
```
pnpm install
```

Build in watch mode and start a Grafana with a provisioned dashboard that exercises resets and offsets (http://localhost:3000):
```
pnpm run dev
pnpm run server
```

Set `GRAFANA_VERSION` to run another Grafana version, for example `GRAFANA_VERSION=11.6.0 pnpm run server`.

Run the checks:
```
pnpm run typecheck
pnpm run lint
pnpm run test:ci
pnpm run e2e   # needs the Grafana from `pnpm run server`
```

Build the plugin:
```
pnpm run build
```
