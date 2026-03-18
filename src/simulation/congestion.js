import { SHOPPER_STATE } from '../constants/shopper.js'
import { SIM } from '../constants/sim.js'

// Compute the congestion map for the current tick.
// Returns Map<sectionKey, { count, shopperIds }>
// sectionKey = `${aisleNumber}:${sectionIndex}` where sectionIndex = floor(bay / SECTION_SIZE)

export function computeCongestionMap(shopperEntries) {
    const map = new Map()

    for (const entry of shopperEntries) {
        const s = entry.shopper
        if (s.state === SHOPPER_STATE.IDLE || s.state === SHOPPER_STATE.COMPLETE) continue

        const loc = s.currentLocation
        if (!loc || loc.aisle == null || loc.bay == null) continue

        const section = Math.floor(loc.bay / SIM.CONGESTION_SECTION_SIZE)
        const key = `${loc.aisle}:${section}`

        if (!map.has(key)) map.set(key, { count: 0, shopperIds: [] })
        const entry2 = map.get(key)
        entry2.count++
        entry2.shopperIds.push(s.id)
    }

    return map
}

// Returns the speed multiplier for a shopper about to enter a section
export function getCongestionSpeedMultiplier(aisleNumber, bayNumber, congestionMap, shopperId) {
    const section = Math.floor(bayNumber / SIM.CONGESTION_SECTION_SIZE)
    const key = `${aisleNumber}:${section}`
    const entry = congestionMap.get(key)
    if (!entry) return 1

    // Don't count the shopper themselves
    const otherCount = entry.shopperIds.includes(shopperId)
        ? entry.count - 1
        : entry.count

    if (otherCount >= 3) return SIM.CONGESTION_SPEED_3
    if (otherCount >= 2) return SIM.CONGESTION_SPEED_2
    return 1
}

// Build a heatmap: Map<sectionKey, { aisleNumber, section, totalDistance }>
export function updateHeatmap(prevHeatmap, shopperEntries) {
    const next = new Map(prevHeatmap)

    for (const entry of shopperEntries) {
        const s = entry.shopper
        if (s.state !== SHOPPER_STATE.WALKING && s.state !== SHOPPER_STATE.RETURNING) continue

        const loc = s.currentLocation
        if (!loc || loc.aisle == null || loc.bay == null) continue

        const section = Math.floor(loc.bay / SIM.CONGESTION_SECTION_SIZE)
        const key = `${loc.aisle}:${section}`

        if (!next.has(key)) next.set(key, { aisleNumber: loc.aisle, section, totalDistance: 0 })
        // Shopper walked roughly WALK_SPEED * SIM_DELTA_S metres this tick
        next.get(key).totalDistance += SIM.WALK_SPEED
    }

    return next
}
