# Shopper Simulation

A tick-based simulation of an online grocery fulfilment operation, modelling pickers navigating a real store layout to fulfil a daily pick target.

Built as a portfolio project to demonstrate simulation architecture, routing algorithms, and interactive canvas rendering.

**[Live demo](https://oskargarlinski.github.io/shopper-simulation/)**

---

## What it simulates

In online grocery fulfilment, pickers walk the store floor collecting items for customer orders. The efficiency of those routes - and how the team is managed across a shift - has a direct impact on cost per order.

This simulation models:

- **Daily pick target** - a team works through a configurable target (e.g. 15,000 items/day). Each picker gets a randomised pick list on every run, reflecting how lane drops and driver routes vary throughout the shift. The simulation runs continuously, respawning individual pickers as they complete, until the target is met.

- **Route optimisation** - two routes are computed per run: a naive route (aisles in numerical order) and an optimised route using a nearest-neighbour heuristic - a practical TSP approximation that picks the physically closest unvisited aisle at each step. Distance and IPH savings are tracked across the full day.

- **Congestion** - a congestion map groups pickers into aisle sections (every 3 bays). When 2+ pickers share a section, walking speed drops proportionally. Accumulated wait time is reported per picker.

- **Cold chain compliance** - chilled and frozen pickers have a 30-minute timer. If they spend too long on the floor without returning to staging, they are forced back - reflecting real cold-chain requirements.

- **Trolley capacity** - each picker has a configurable trolley capacity. When full, they return to their zone staging area to dispatch and restart.

- **Exceptions and substitutions** - a 5% chance of an exception per pick (damaged item, missing stock) adds a 30-second penalty. Out-of-stock items trigger substitution logic.

---

## Key metrics

| Metric | Description |
|---|---|
| **IPH** | Items Per Hour - the primary warehouse fulfilment KPI |
| **Avg dist saved** | Mean metres saved per run by optimised vs naive routing, averaged across the full day |
| **Congestion lost** | Seconds lost per picker to aisle congestion |
| **Daily progress** | Items picked vs daily target, with live progress bar |

---

## Features

- Canvas renderer with zoom/pan (react-konva)
- Click any picker dot to inspect state, progress, trolley fill, route comparison, substitutions, and exception history
- Toggle route visualisation - see the remaining optimised path, or compare naive vs optimised routes side by side
- Heatmap overlay showing picker traffic density
- Live IPH chart (recharts)
- Adjustable speed control (0.25x to 64x, log-scale slider)
- Store editor - paint your own layout with zone types (ambient/chilled/frozen), then run the simulation against it
- CSV metrics export
- Configurable parameters: daily target, items per picker (min/max range), trolley capacity, total pickers

---

## Tech stack

- **React 18** + **Vite**
- **react-konva** - canvas rendering (zoom/pan, shopper animation, heatmap, route overlay)
- **Zustand** - state management (avoids re-render storms on fast tick loops)
- **Recharts** - live IPH chart

---

## Architecture

The simulation is a pure functional tick loop. Each call to `tickSimulator(sim)` returns a new immutable state object - no mutation, no side effects. This makes the system deterministic and straightforward to reason about.

```
src/
  simulation/
    simulator.js    - tick loop, shopper spawning, daily target tracking
    shopper.js      - all 9 state transitions (IDLE, WALKING, THINKING, PICKING,
                      SUBSTITUTING, WAITING, RETURNING, EXCEPTION, COMPLETE)
    router.js       - naive route, nearest-neighbour optimised route, route comparison
    congestion.js   - congestion map (section occupancy -> speed penalty)
  layout/
    storeModel.js   - GridLayout -> store object (aisle/bay/side model)
    locationUtils.js - 2D distance calculation across two-bank store geometry
    productGenerator.js - distributes products across bays
  canvas/
    AisleLayer.jsx  - static shelf geometry (listening=false, only draws on store change)
    ShopperLayer.jsx - picker dots, pulse animation, pickup particles (redraws each tick)
    RouteLayer.jsx  - dashed route overlay
    HeatmapLayer.jsx - traffic density overlay
  store/
    useSimStore.js  - tick interval, speed control, build/reset
    useEditorStore.js - grid layout draft
    useUIStore.js   - selected picker, panel visibility
```

The store editor produces a `GridLayout` (a grid of cells with zone assignments) that is compiled by `gridToStore()` into the same aisle/bay/side model the simulation consumes. Any store configuration can be drawn and simulated without code changes.

Distance calculations use a two-bank geometry model - aisles are sorted by zone type and split into top/bottom banks, and cross-bank travel always routes through the main cross-aisle, matching how pickers actually navigate a real store.

---

## Getting started

```bash
npm install
npm run dev
```

```bash
npm run build
```
