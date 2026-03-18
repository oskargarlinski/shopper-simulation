import { SHOPPER_STATE } from '../constants/shopper.js'
import { SIM, SIM_DELTA_S } from '../constants/sim.js'
import { SHOP_TYPE } from '../constants/store.js'
import { buildOptimisedRoute, buildNaiveRoute, compareRoutes, getZoneAisles } from './router.js'
import { createShopper, startShopper, tickShopper, getIPH, getProgress } from './shopper.js'
import { computeCongestionMap, updateHeatmap } from './congestion.js'

// ─── Pick list generator ─────────────────────────────────────────────────────

export function generatePickList(store, shopType, itemCount = 40) {
    const zoneAisles = getZoneAisles(store, shopType)
    const pickList = []
    const usedIds = new Set()

    const candidates = []
    for (const aisle of zoneAisles) {
        for (const side of ['L', 'R']) {
            for (const bay of aisle.sides[side]) {
                for (const products of Object.values(bay.levels)) {
                    for (const product of products) {
                        if (product.inStock && !usedIds.has(product.id)) {
                            candidates.push(product)
                        }
                    }
                }
            }
        }
    }

    const shuffled = candidates.sort(() => Math.random() - 0.5)

    const seenAisles = new Set()
    const spreadFirst = shuffled.filter(p => {
        if (seenAisles.has(p.location.aisle)) return false
        seenAisles.add(p.location.aisle)
        return true
    })
    const rest = shuffled.filter(p => !spreadFirst.includes(p))
    const ordered = [...spreadFirst, ...rest].slice(0, itemCount)

    for (const product of ordered) {
        usedIds.add(product.id)
        pickList.push({
            product,
            quantity: Math.random() < 0.7 ? 1
                : Math.random() < 0.66 ? 2
                    : Math.floor(Math.random() * 3) + 3,
        })
    }

    return pickList.sort((a, b) =>
        a.product.location.aisle - b.product.location.aisle ||
        a.product.location.bay - b.product.location.bay
    )
}

// ─── Zone-weighted random shop type ──────────────────────────────────────────

function pickRandomZone(store) {
    const candidates = [SHOP_TYPE.AMBIENT, SHOP_TYPE.CHILLED, SHOP_TYPE.FROZEN]
        .map(shopType => ({ shopType, weight: getZoneAisles(store, shopType).length }))
        .filter(z => z.weight > 0)
    if (candidates.length === 0) return SHOP_TYPE.AMBIENT
    const total = candidates.reduce((n, z) => n + z.weight, 0)
    let r = Math.random() * total
    for (const z of candidates) {
        r -= z.weight
        if (r <= 0) return z.shopType
    }
    return candidates[candidates.length - 1].shopType
}

// ─── Simulator factory ───────────────────────────────────────────────────────

export function createSimulator(store, substituteMap, config) {
    const totalShoppers = config.totalShoppers ?? 4
    const shoppers = []

    for (let i = 0; i < totalShoppers; i++) {
        shoppers.push(buildShopperEntry(store, config))
    }

    return {
        store,
        substituteMap,
        _config: config,
        shoppers,
        tick: 0,
        running: false,
        congestion: new Map(),
        heatmap: new Map(),
        iphHistory: [],
        cumulativeItemsPicked: 0,
        cumulativeDistSaved: 0,
        cumulativeIPHGain: 0,
        cumulativeComparisonRuns: 0,
        totalRespawns: 0,
    }
}

// Build a single shopper entry - randomly assigns zone on each call
function buildShopperEntry(store, config) {
    const shopType = pickRandomZone(store)
    const itemsMin = config.itemsMin ?? 20
    const itemsMax = config.itemsMax ?? 60
    const trolleyCapacity = config.trolleyCapacity ?? SIM.TROLLEY_CAPACITY
    const zoneAisles = getZoneAisles(store, shopType)

    const itemsThisRun = Math.round(itemsMin + Math.random() * (itemsMax - itemsMin))
    const pickList = generatePickList(store, shopType, itemsThisRun)
    const startLoc = { aisle: zoneAisles[0].number, side: 'L', bay: 1, level: 'A', position: 1 }

    const naiveRoute = buildNaiveRoute(store, shopType, pickList)
    const optimisedRoute = buildOptimisedRoute(store, shopType, pickList)
    const comparison = compareRoutes(naiveRoute, optimisedRoute)

    const routeIds = optimisedRoute.stops.map(s => s.item.product.id)
    const routeSet = new Set(routeIds)
    const orderedPickList = [
        ...routeIds.map(id => pickList.find(p => p.product.id === id)).filter(Boolean),
        ...pickList.filter(p => !routeSet.has(p.product.id)),
    ]

    const shopper = createShopper(shopType, orderedPickList, startLoc, { trolleyCapacity })
    return { shopper: startShopper(shopper), naiveRoute, optimisedRoute, comparison }
}

// Respawn a single shopper at entryIdx, accumulating their completed items + comparison data
export function respawnSingleShopper(sim, entryIdx) {
    const entry = sim.shoppers[entryIdx]
    const newEntry = buildShopperEntry(sim.store, sim._config)
    const newShoppers = sim.shoppers.map((e, i) => i === entryIdx ? newEntry : e)
    const comp = entry.comparison
    return {
        ...sim,
        shoppers: newShoppers,
        cumulativeItemsPicked: sim.cumulativeItemsPicked + entry.shopper.itemsPicked,
        cumulativeDistSaved: (sim.cumulativeDistSaved || 0) + parseFloat(comp?.savings?.distMetres || 0),
        cumulativeIPHGain: (sim.cumulativeIPHGain || 0) + (comp?.savings?.iphGain || 0),
        cumulativeComparisonRuns: (sim.cumulativeComparisonRuns || 0) + 1,
        totalRespawns: (sim.totalRespawns || 0) + 1,
    }
}

// ─── Core tick (pure function) ───────────────────────────────────────────────

export function tickSimulator(sim, deltaSeconds = SIM_DELTA_S) {
    // Recompute congestion before advancing shoppers
    const congestion = computeCongestionMap(sim.shoppers)

    const updatedShoppers = sim.shoppers.map(entry => ({
        ...entry,
        shopper: tickShopper(
            entry.shopper,
            deltaSeconds,
            sim.store,
            sim.substituteMap,
            congestion
        ),
    }))

    const newTick = sim.tick + 1
    const heatmap = updateHeatmap(sim.heatmap, updatedShoppers)

    // Record IPH snapshot periodically
    let iphHistory = sim.iphHistory
    if (newTick % SIM.IPH_SNAPSHOT_TICKS === 0) {
        const all = updatedShoppers.map(e => e.shopper)
        const activeIPHs = all.filter(s => s.timeElapsed > 1).map(s => getIPH(s))
        const teamIPH = activeIPHs.length > 0
            ? Math.round(activeIPHs.reduce((a, b) => a + b, 0) / activeIPHs.length)
            : 0
        iphHistory = [...iphHistory, { tick: newTick, teamIPH }]
    }

    return {
        ...sim,
        tick: newTick,
        shoppers: updatedShoppers,
        congestion,
        heatmap,
        iphHistory,
    }
}

// ─── Derived stats ───────────────────────────────────────────────────────────

export function getSimStats(sim) {
    const all = sim.shoppers.map(e => e.shopper)
    const complete = all.filter(s => s.state === SHOPPER_STATE.COMPLETE)
    const active = all.filter(s =>
        s.state !== SHOPPER_STATE.COMPLETE && s.state !== SHOPPER_STATE.IDLE
    )

    const totalItemsPicked = all.reduce((n, s) => n + s.itemsPicked, 0)
    const totalDistance = all.reduce((n, s) => n + s.distanceWalked, 0)
    const totalExceptions = all.reduce((n, s) => n + (s.exceptionsHit || 0), 0)
    const totalCongestionWait = all.reduce((n, s) => n + (s.congestionWaitTime || 0), 0)

    const elapsedSec = sim.tick * SIM_DELTA_S
    const activeIPHs = all.filter(s => s.timeElapsed > 1).map(s => getIPH(s))
    const teamIPH = activeIPHs.length > 0
        ? Math.round(activeIPHs.reduce((a, b) => a + b, 0) / activeIPHs.length)
        : 0

    // Cumulative route comparison averages across all completed runs
    const currentComparisons = sim.shoppers.map(e => e.comparison)
    const currentDistSaved = currentComparisons.reduce((n, c) => n + parseFloat(c?.savings?.distMetres || 0), 0)
    const currentIPHGain = currentComparisons.reduce((n, c) => n + (c?.savings?.iphGain || 0), 0)
    const totalCompRuns = (sim.cumulativeComparisonRuns || 0) + currentComparisons.length
    const totalDistSaved = (sim.cumulativeDistSaved || 0) + currentDistSaved
    const totalIPHGainSum = (sim.cumulativeIPHGain || 0) + currentIPHGain
    const avgDistSaved = totalCompRuns > 0 ? totalDistSaved / totalCompRuns : 0
    const avgIPHGain = totalCompRuns > 0 ? totalIPHGainSum / totalCompRuns : 0

    const cumulativeItemsPicked = (sim.cumulativeItemsPicked || 0) + totalItemsPicked
    const totalRespawns = sim.totalRespawns || 0

    return {
        totalShoppers: all.length,
        activeShoppers: active.length,
        completeShoppers: complete.length,
        totalItemsPicked,
        cumulativeItemsPicked,
        totalRespawns,
        totalDistanceM: totalDistance.toFixed(1),
        teamIPH,
        elapsedSec,
        avgDistSavedM: avgDistSaved.toFixed(1),
        avgIPHGain: Math.round(avgIPHGain),
        totalExceptions,
        totalCongestionWaitSec: Math.round(totalCongestionWait),
        perShopper: sim.shoppers.map(entry => ({
            id: entry.shopper.id,
            shopType: entry.shopper.shopType,
            state: entry.shopper.state,
            itemsPicked: entry.shopper.itemsPicked,
            totalItems: entry.shopper.items.length,
            iph: getIPH(entry.shopper),
            progress: getProgress(entry.shopper),
            distanceM: entry.shopper.distanceWalked.toFixed(1),
            currentItem: entry.shopper.currentItem?.product?.name || null,
            nextLocation: entry.shopper.nextLocation,
            exceptionsHit: entry.shopper.exceptionsHit || 0,
            congestionWaitTime: Math.round(entry.shopper.congestionWaitTime || 0),
            trolley: entry.shopper.trolley,
            comparison: entry.comparison,
        })),
    }
}
