import { ZONE, AISLE_TYPE, ALL_LEVELS } from '../constants/store.js'

// GridLayout format:
// {
//   rows: number,       max number of aisle rows
//   cols: number,       max number of bays per row
//   cellSizeM: 0.9,     metres per bay
//   cells: boolean[][],  cells[row][col] = is this bay active?
//   zones: {            per-row zone config
//     leftZone: string,
//     rightZone: string,
//   }[]
// }

// Returns an AisleMeta-compatible aisle object matching v1 storeGenerator.js output shape
function buildAisleFromRow(aisleNumber, rowIdx, numBays, leftZone, rightZone) {
    // Determine aisle type
    let type
    if (leftZone === ZONE.FROZEN && rightZone === ZONE.FROZEN) {
        type = AISLE_TYPE.FROZEN
    } else if (leftZone === ZONE.CHILLED && rightZone === ZONE.CHILLED) {
        type = AISLE_TYPE.CHILLED
    } else if (leftZone === ZONE.AMBIENT && rightZone === ZONE.AMBIENT) {
        type = AISLE_TYPE.STANDARD
    } else {
        type = AISLE_TYPE.MIXED
    }

    const levels = ALL_LEVELS.slice(0, 6)

    const sides = {}
    for (const side of ['L', 'R']) {
        const zone = side === 'L' ? leftZone : rightZone
        const bays = []
        for (let b = 1; b <= numBays; b++) {
            const bayLevels = {}
            for (const level of levels) {
                bayLevels[level] = []
            }
            bays.push({ number: b, zone, levels: bayLevels })
        }
        sides[side] = bays
    }

    const rules = type === AISLE_TYPE.MIXED ? [
        { side: 'L', bays: 'all', zone: leftZone },
        { side: 'R', bays: 'all', zone: rightZone },
    ] : []

    return {
        number: aisleNumber,
        internalCode: String(aisleNumber).padStart(2, '0'),
        type,
        numBays,
        levels,
        sides,
        rules,
        plinthFront: null,
        plinthBack: null,
    }
}

// Zone sort order - must match AisleLayer.jsx ZONE_ORDER exactly
const ZONE_ORDER = { FROZEN: 0, CHILLED: 1, MIXED: 2, STANDARD: 3 }

// Annotates each aisle in the store with its physical bank ('top'|'bottom') and colIdx.
// This must be called after gridToStore() so distanceBetween() can use real 2D distances.
export function annotateAislePositions(store) {
    const sorted = [...store.aisles].sort(
        (a, b) => (ZONE_ORDER[a.type] ?? 3) - (ZONE_ORDER[b.type] ?? 3)
    )
    const topBankCount = Math.ceil(sorted.length / 2)
    sorted.forEach((aisle, idx) => {
        // Mutates in place - same object reference exists in store.aisleMap
        aisle.bank = idx < topBankCount ? 'top' : 'bottom'
        aisle.colIdx = idx < topBankCount ? idx : idx - topBankCount
    })
}

// Convert a GridLayout to the v1-compatible store object
export function gridToStore(layout) {
    const aisles = []
    let aisleNumber = 1

    for (let row = 0; row < layout.rows; row++) {
        const rowCells = layout.cells[row] || []
        // Count active bays from the start (contiguous run)
        let numBays = 0
        for (let col = 0; col < layout.cols; col++) {
            if (rowCells[col]) numBays = col + 1
        }
        if (numBays === 0) continue  // inactive row

        const zoneConfig = layout.zones[row] || { leftZone: ZONE.AMBIENT, rightZone: ZONE.AMBIENT }
        aisles.push(buildAisleFromRow(
            aisleNumber++,
            row,
            numBays,
            zoneConfig.leftZone,
            zoneConfig.rightZone
        ))
    }

    return {
        config: {
            mainAisleCount: aisles.length,
            shoppers: deriveShopperCounts(aisles),
        },
        aisles,
        specialSections: {},
        aisleMap: Object.fromEntries(aisles.map(a => [a.number, a])),
    }
}

function deriveShopperCounts(aisles) {
    const ambient = aisles.filter(a => a.type === 'STANDARD' || a.type === 'MIXED').length
    const chilled = aisles.filter(a => a.type === 'CHILLED' || a.type === 'MIXED').length
    const frozen = aisles.filter(a => a.type === 'FROZEN').length

    const total = Math.max(1, Math.ceil(ambient / 3))
        + (chilled > 0 ? Math.max(1, Math.ceil(chilled / 2)) : 0)
        + (frozen > 0  ? Math.max(1, Math.ceil(frozen  / 2)) : 0)

    return { total, ambient, chilled, frozen }
}

// Convert a store back to a GridLayout (for loading presets into the editor)
export function storeToGrid(store, cols = 20) {
    const rows = store.aisles.length
    const cells = Array.from({ length: rows }, (_, i) => {
        const numBays = store.aisles[i].numBays
        return Array.from({ length: cols }, (_, col) => col < numBays)
    })

    const zones = store.aisles.map(aisle => {
        let leftZone = ZONE.AMBIENT
        let rightZone = ZONE.AMBIENT

        if (aisle.type === 'CHILLED') {
            leftZone = rightZone = ZONE.CHILLED
        } else if (aisle.type === 'FROZEN') {
            leftZone = rightZone = ZONE.FROZEN
        } else if (aisle.type === 'MIXED' && aisle.rules) {
            for (const rule of aisle.rules) {
                if (rule.side === 'L') leftZone = rule.zone
                if (rule.side === 'R') rightZone = rule.zone
            }
        }

        return { leftZone, rightZone }
    })

    return { rows, cols, cellSizeM: 0.9, cells, zones }
}

// Create an empty GridLayout
export function createEmptyGrid(rows = 20, cols = 20) {
    return {
        rows,
        cols,
        cellSizeM: 0.9,
        cells: Array.from({ length: rows }, () => Array(cols).fill(false)),
        zones: Array.from({ length: rows }, () => ({ leftZone: ZONE.AMBIENT, rightZone: ZONE.AMBIENT })),
    }
}
