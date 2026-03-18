import { ZONE } from '../constants/store.js'

const A = ZONE.AMBIENT
const C = ZONE.CHILLED
const F = ZONE.FROZEN

function makeRow(numBays, leftZone = A, rightZone = A, cols = 20) {
    return {
        cells: Array.from({ length: cols }, (_, i) => i < numBays),
        zone: { leftZone, rightZone },
    }
}

function buildGrid(rowDefs, cols = 20) {
    const rows = rowDefs.length
    return {
        rows,
        cols,
        cellSizeM: 0.9,
        cells: rowDefs.map(r => r.cells),
        zones: rowDefs.map(r => r.zone),
    }
}

// Large store - equivalent to v1 large preset (34 aisles)
export const PRESET_LARGE = buildGrid([
    // Chilled aisles 1–5
    makeRow(14, C, C),
    makeRow(13, C, C),
    makeRow(14, C, C),
    makeRow(13, C, C),
    makeRow(14, C, C),
    // Ambient aisles 6–16
    makeRow(14, A, A),
    makeRow(16, A, A),
    makeRow(14, A, A),
    makeRow(14, A, A),
    makeRow(15, A, A),
    makeRow(14, A, A),
    makeRow(16, A, A),
    makeRow(14, A, A),
    makeRow(14, A, A),
    makeRow(15, A, A),
    makeRow(14, A, A),
    // Frozen aisles 17–18
    makeRow(10, F, F),
    makeRow(10, F, F),
    // Ambient aisles 19–29
    makeRow(14, A, A),
    makeRow(15, A, A),
    makeRow(14, A, A),
    makeRow(16, A, A),
    makeRow(14, A, A),
    makeRow(14, A, A),
    makeRow(15, A, A),
    makeRow(14, A, A),
    makeRow(14, A, A),
    makeRow(15, A, A),
    makeRow(14, A, A),
    // Chilled aisle 30
    makeRow(13, C, C),
    // Mixed aisles 31–32
    makeRow(14, C, A),
    makeRow(14, C, A),
    // Ambient 33–34
    makeRow(12, A, A),
    makeRow(12, A, A),
])

// Medium store - equivalent to v1 medium preset (20 aisles)
export const PRESET_MEDIUM = buildGrid([
    // Chilled 1–3
    makeRow(12, C, C),
    makeRow(11, C, C),
    makeRow(12, C, C),
    // Ambient 4–9
    makeRow(13, A, A),
    makeRow(12, A, A),
    makeRow(13, A, A),
    makeRow(12, A, A),
    makeRow(13, A, A),
    makeRow(12, A, A),
    // Frozen 10
    makeRow(8, F, F),
    // Ambient 11–17
    makeRow(12, A, A),
    makeRow(13, A, A),
    makeRow(12, A, A),
    makeRow(13, A, A),
    makeRow(12, A, A),
    makeRow(13, A, A),
    makeRow(12, A, A),
    // Chilled 18
    makeRow(11, C, C),
    // Mixed 19
    makeRow(12, C, A),
    // Ambient 20
    makeRow(10, A, A),
])

// Small store - equivalent to v1 small preset (10 aisles)
export const PRESET_SMALL = buildGrid([
    // Chilled 1–2
    makeRow(10, C, C),
    makeRow(10, C, C),
    // Ambient 3–4
    makeRow(11, A, A),
    makeRow(12, A, A),
    // Frozen 5
    makeRow(8, F, F),
    // Ambient 6–8
    makeRow(11, A, A),
    makeRow(12, A, A),
    makeRow(11, A, A),
    // Chilled 9
    makeRow(10, C, C),
    // Ambient 10
    makeRow(10, A, A),
])

export const PRESETS = {
    large: { label: 'Large Superstore', layout: PRESET_LARGE },
    medium: { label: 'Medium Local', layout: PRESET_MEDIUM },
    small: { label: 'Small Express', layout: PRESET_SMALL },
}
