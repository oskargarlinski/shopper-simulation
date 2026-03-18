import { SIM } from '../constants/sim.js'

// '07-R10-B-3' → { aisle: 7, side: 'R', bay: 10, level: 'B', position: 3 }
export function parseLocation(code) {
    const parts = code.split('-')
    const aisleNum = parseInt(parts[0])
    const side = parts[1][0]
    const bayNum = parseInt(parts[1].slice(1))
    const level = parts[2]
    const position = parseInt(parts[3])
    return { aisle: aisleNum, side, bay: bayNum, level, position }
}

// { aisle: 7, side: 'R', bay: 10, level: 'B', position: 3 } → '07-R10-B-3'
export function formatLocation(loc) {
    const aisle = String(loc.aisle).padStart(2, '0')
    return `${aisle}-${loc.side}${loc.bay}-${loc.level}-${loc.position}`
}

export function getBay(store, loc) {
    const aisle = store.aisleMap[loc.aisle]
    if (!aisle) return null
    const side = aisle.sides[loc.side]
    if (!side) return null
    return side.find(b => b.number === loc.bay) || null
}

export function getProductsAt(store, loc) {
    const bay = getBay(store, loc)
    if (!bay) return []
    return bay.levels[loc.level] || []
}

export function getProductAt(store, loc) {
    const products = getProductsAt(store, loc)
    return products[loc.position - 1] || null
}

// Returns the physical distance in metres between two locations.
// Uses bank + colIdx annotations (added by annotateAislePositions) for accurate
// two-bank store geometry. Falls back to linear estimate if annotations are absent.
export function distanceBetween(locA, locB, store) {
    const aisleA = store.aisleMap[locA.aisle]
    const aisleB = store.aisleMap[locB.aisle]
    if (!aisleA || !aisleB) return 0

    // Same aisle
    if (locA.aisle === locB.aisle) {
        if (locA.side === locB.side) return Math.abs(locA.bay - locB.bay) * SIM.BAY_WIDTH_M
        return SIM.AISLE_WIDTH_M + Math.abs(locA.bay - locB.bay) * SIM.BAY_WIDTH_M
    }

    // Use annotated physical positions if available
    if (aisleA.bank != null && aisleA.colIdx != null) {
        const colDist = Math.abs(aisleA.colIdx - aisleB.colIdx) * SIM.AISLE_WIDTH_M

        if (aisleA.bank === aisleB.bank) {
            // Same bank - exit through front or back corridor, whichever is shorter.
            // Top bank:    front = entrance side (bay 1), back = cross-aisle side (bay N)
            // Bottom bank: front = cross-aisle side (bay 1), back = back-wall side (bay N)
            const frontA = (locA.bay - 1) * SIM.BAY_WIDTH_M
            const frontB = (locB.bay - 1) * SIM.BAY_WIDTH_M
            const backA  = (aisleA.numBays - locA.bay) * SIM.BAY_WIDTH_M
            const backB  = (aisleB.numBays - locB.bay) * SIM.BAY_WIDTH_M
            return Math.min(frontA + colDist + frontB, backA + colDist + backB)
        }

        // Different banks - must cross the main cross-aisle.
        // Top bank: cross-aisle is at bay N end.
        // Bottom bank: cross-aisle is at bay 1 end.
        const exitA = aisleA.bank === 'top'
            ? (aisleA.numBays - locA.bay) * SIM.BAY_WIDTH_M   // walk to bay N
            : (locA.bay - 1) * SIM.BAY_WIDTH_M                // walk to bay 1
        const exitB = aisleB.bank === 'top'
            ? (aisleB.numBays - locB.bay) * SIM.BAY_WIDTH_M
            : (locB.bay - 1) * SIM.BAY_WIDTH_M
        return exitA + SIM.MAIN_CORR_M + colDist + exitB
    }

    // Fallback: legacy linear estimate (no annotation present)
    const frontExit = (locA.bay * SIM.BAY_WIDTH_M)
        + (Math.abs(locA.aisle - locB.aisle) * SIM.AISLE_WIDTH_M)
        + (locB.bay * SIM.BAY_WIDTH_M)
    const backExitA = (aisleA.numBays - locA.bay) * SIM.BAY_WIDTH_M
    const backExitB = (aisleB.numBays - locB.bay) * SIM.BAY_WIDTH_M
    return Math.min(frontExit, backExitA + (Math.abs(locA.aisle - locB.aisle) * SIM.AISLE_WIDTH_M) + backExitB)
}
