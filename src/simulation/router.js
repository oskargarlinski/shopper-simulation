import { SHOP_TYPE, AISLE_TYPE } from '../constants/store.js'
import { SIM } from '../constants/sim.js'
import { distanceBetween } from '../layout/locationUtils.js'

export function getZoneAisles(store, shopType) {
    const aisles = []

    for (const aisle of store.aisles) {
        if (shopType === SHOP_TYPE.FROZEN) {
            if (aisle.type === AISLE_TYPE.FROZEN) aisles.push(aisle)
            continue
        }
        if (shopType === SHOP_TYPE.CHILLED) {
            if (aisle.type === AISLE_TYPE.CHILLED || aisle.type === AISLE_TYPE.MIXED) {
                aisles.push(aisle)
            }
            continue
        }
        if (shopType === SHOP_TYPE.AMBIENT) {
            if (aisle.type === AISLE_TYPE.STANDARD || aisle.type === AISLE_TYPE.MIXED) {
                aisles.push(aisle)
            }
        }
    }

    return aisles.sort((a, b) => a.number - b.number)
}

function aisleEntryPoints(aisle) {
    return { front: 1, back: aisle.numBays }
}

function groupByAisle(pickList) {
    const map = new Map()
    for (const item of pickList) {
        const n = item.product.location.aisle
        if (!map.has(n)) map.set(n, [])
        map.get(n).push(item)
    }
    return map
}

function sortItemsByDirection(items, enterFromFront) {
    return [...items].sort((a, b) => {
        const bayA = a.product.location.bay
        const bayB = b.product.location.bay
        return enterFromFront ? bayA - bayB : bayB - bayA
    })
}

// ─── Naive Route (serpentine through all zone aisles) ────────────────────────

export function buildNaiveRoute(store, shopType, pickList) {
    const zoneAisles = getZoneAisles(store, shopType)
    const itemsByAisle = groupByAisle(pickList)
    const route = []
    let totalDist = 0

    let currentLocation = {
        aisle: zoneAisles[0]?.number || 1,
        side: 'L', bay: 1, level: 'A', position: 1,
    }

    zoneAisles.forEach((aisle, idx) => {
        const enterFromFront = idx % 2 === 0
        const { front, back } = aisleEntryPoints(aisle)
        const entryBay = enterFromFront ? front : back
        const exitBay = enterFromFront ? back : front

        const entryLocation = { aisle: aisle.number, side: 'L', bay: entryBay, level: 'A', position: 1 }
        totalDist += distanceBetween(currentLocation, entryLocation, store)

        const aisleItems = itemsByAisle.get(aisle.number) || []
        const sortedItems = sortItemsByDirection(aisleItems, enterFromFront)

        for (const item of sortedItems) {
            const itemLocation = item.product.location
            const distToItem = distanceBetween(
                route.length > 0 ? route[route.length - 1].location : entryLocation,
                itemLocation,
                store
            )
            totalDist += distToItem
            route.push({ item, location: itemLocation, distFromPrev: distToItem, cumulativeDist: totalDist })
        }

        const exitLocation = { aisle: aisle.number, side: 'L', bay: exitBay, level: 'A', position: 1 }
        totalDist += distanceBetween(entryLocation, exitLocation, store)
        currentLocation = exitLocation
    })

    return {
        type: 'NAIVE',
        stops: route,
        totalDist,
        totalTime: estimateTime(route, totalDist),
    }
}

// ─── Optimised Route (nearest-neighbour aisle ordering + smart entry/exit) ───

export function buildOptimisedRoute(store, shopType, pickList) {
    const zoneAisles = getZoneAisles(store, shopType)
    const itemsByAisle = groupByAisle(pickList)
    const route = []
    let totalDist = 0

    const aislesWithItems = zoneAisles.filter(a => itemsByAisle.has(a.number))
    if (aislesWithItems.length === 0) return { type: 'OPTIMISED', stops: [], totalDist: 0, totalTime: 0 }

    let currentLocation = {
        aisle: aislesWithItems[0].number, side: 'L', bay: 1, level: 'A', position: 1,
    }

    // Nearest-neighbour: always go to the physically closest aisle next
    const remaining = [...aislesWithItems]
    const orderedAisles = []
    while (remaining.length > 0) {
        let bestIdx = 0
        let bestDist = Infinity
        for (let i = 0; i < remaining.length; i++) {
            const a = remaining[i]
            const frontLoc = { aisle: a.number, side: 'L', bay: 1, level: 'A', position: 1 }
            const backLoc  = { aisle: a.number, side: 'L', bay: a.numBays, level: 'A', position: 1 }
            const d = Math.min(
                distanceBetween(currentLocation, frontLoc, store),
                distanceBetween(currentLocation, backLoc,  store)
            )
            if (d < bestDist) { bestDist = d; bestIdx = i }
        }
        orderedAisles.push(remaining[bestIdx])
        // Advance currentLocation to the last item in this aisle so the next
        // nearest-neighbour search starts from the right place
        const aisleItems = itemsByAisle.get(remaining[bestIdx].number) || []
        if (aisleItems.length > 0) {
            currentLocation = aisleItems[aisleItems.length - 1].product.location
        }
        remaining.splice(bestIdx, 1)
    }

    // Reset for actual route building
    currentLocation = { aisle: orderedAisles[0].number, side: 'L', bay: 1, level: 'A', position: 1 }

    for (const aisle of orderedAisles) {
        const { front, back } = aisleEntryPoints(aisle)
        const aisleItems = itemsByAisle.get(aisle.number) || []

        const frontEntryLoc = { aisle: aisle.number, side: 'L', bay: front, level: 'A', position: 1 }
        const backEntryLoc = { aisle: aisle.number, side: 'L', bay: back, level: 'A', position: 1 }

        const distToFront = distanceBetween(currentLocation, frontEntryLoc, store)
        const distToBack = distanceBetween(currentLocation, backEntryLoc, store)
        const enterFromFront = distToFront <= distToBack

        totalDist += Math.min(distToFront, distToBack)

        const sortedItems = sortItemsByDirection(aisleItems, enterFromFront)

        let prevLocation = enterFromFront ? frontEntryLoc : backEntryLoc
        for (const item of sortedItems) {
            const itemLocation = item.product.location
            const distToItem = distanceBetween(prevLocation, itemLocation, store)
            totalDist += distToItem
            route.push({
                item, location: itemLocation,
                distFromPrev: distToItem, cumulativeDist: totalDist,
                enteredFromFront: enterFromFront,
            })
            prevLocation = itemLocation
        }

        const lastBay = sortedItems[sortedItems.length - 1].product.location.bay
        const distToFrontExit = Math.abs(lastBay - front) * SIM.BAY_WIDTH_M
        const distToBackExit = Math.abs(lastBay - back) * SIM.BAY_WIDTH_M
        const exitBay = distToFrontExit <= distToBackExit ? front : back

        currentLocation = { aisle: aisle.number, side: 'L', bay: exitBay, level: 'A', position: 1 }
        totalDist += Math.min(distToFrontExit, distToBackExit)
    }

    return { type: 'OPTIMISED', stops: route, totalDist, totalTime: estimateTime(route, totalDist) }
}

// ─── Congestion-Aware Route (penalises occupied aisles) ──────────────────────

export function buildCongestionAwareRoute(store, shopType, pickList, congestionMap) {
    const zoneAisles = getZoneAisles(store, shopType)
    const itemsByAisle = groupByAisle(pickList)
    const route = []
    let totalDist = 0

    let aislesWithItems = zoneAisles.filter(a => itemsByAisle.has(a.number))
    if (aislesWithItems.length === 0) return { type: 'CONGESTION_AWARE', stops: [], totalDist: 0, totalTime: 0 }

    let currentLocation = {
        aisle: aislesWithItems[0].number, side: 'L', bay: 1, level: 'A', position: 1,
    }

    // Score each aisle: distance + congestion penalty
    const scored = aislesWithItems.map(aisle => {
        const frontEntryLoc = { aisle: aisle.number, side: 'L', bay: 1, level: 'A', position: 1 }
        const dist = distanceBetween(currentLocation, frontEntryLoc, store)
        const occupancy = getAisleOccupancy(aisle.number, aisle.numBays, congestionMap)
        return { aisle, score: dist + occupancy * SIM.CONGESTION_PENALTY_M }
    })

    // Sort by score (ascending)
    aislesWithItems = scored.sort((a, b) => a.score - b.score).map(s => s.aisle)

    for (const aisle of aislesWithItems) {
        const { front, back } = aisleEntryPoints(aisle)
        const aisleItems = itemsByAisle.get(aisle.number) || []

        const frontEntryLoc = { aisle: aisle.number, side: 'L', bay: front, level: 'A', position: 1 }
        const backEntryLoc = { aisle: aisle.number, side: 'L', bay: back, level: 'A', position: 1 }

        const distToFront = distanceBetween(currentLocation, frontEntryLoc, store)
        const distToBack = distanceBetween(currentLocation, backEntryLoc, store)
        const enterFromFront = distToFront <= distToBack

        totalDist += Math.min(distToFront, distToBack)

        const sortedItems = sortItemsByDirection(aisleItems, enterFromFront)

        let prevLocation = enterFromFront ? frontEntryLoc : backEntryLoc
        for (const item of sortedItems) {
            const itemLocation = item.product.location
            const distToItem = distanceBetween(prevLocation, itemLocation, store)
            totalDist += distToItem
            route.push({
                item, location: itemLocation,
                distFromPrev: distToItem, cumulativeDist: totalDist,
                enteredFromFront: enterFromFront,
            })
            prevLocation = itemLocation
        }

        const lastBay = sortedItems[sortedItems.length - 1].product.location.bay
        const distToFrontExit = Math.abs(lastBay - front) * SIM.BAY_WIDTH_M
        const distToBackExit = Math.abs(lastBay - back) * SIM.BAY_WIDTH_M
        const exitBay = distToFrontExit <= distToBackExit ? front : back

        currentLocation = { aisle: aisle.number, side: 'L', bay: exitBay, level: 'A', position: 1 }
        totalDist += Math.min(distToFrontExit, distToBackExit)
    }

    return { type: 'CONGESTION_AWARE', stops: route, totalDist, totalTime: estimateTime(route, totalDist) }
}

function getAisleOccupancy(aisleNumber, numBays, congestionMap) {
    if (!congestionMap) return 0
    let total = 0
    const sections = Math.ceil(numBays / SIM.CONGESTION_SECTION_SIZE)
    for (let s = 0; s < sections; s++) {
        const key = `${aisleNumber}:${s}`
        const entry = congestionMap.get(key)
        if (entry) total += entry.count
    }
    return total
}

function estimateTime(stops, totalDist) {
    const walkTime = totalDist / SIM.WALK_SPEED
    const pickTime = stops.reduce((acc, stop) => {
        const qty = stop.item.quantity
        return acc + SIM.PICK_TIME_S + (qty - 1) * SIM.MULTI_PICK_TIME_S
    }, 0)
    return walkTime + pickTime
}

export function compareRoutes(naiveRoute, optimisedRoute) {
    const distSaved = naiveRoute.totalDist - optimisedRoute.totalDist
    const timeSaved = naiveRoute.totalTime - optimisedRoute.totalTime
    const distPct = naiveRoute.totalDist > 0
        ? ((distSaved / naiveRoute.totalDist) * 100).toFixed(1)
        : '0.0'
    const timePct = naiveRoute.totalTime > 0
        ? ((timeSaved / naiveRoute.totalTime) * 100).toFixed(1)
        : '0.0'

    const naiveIph = naiveRoute.totalTime > 0
        ? Math.round((naiveRoute.stops.length / naiveRoute.totalTime) * 3600)
        : 0
    const optimIph = optimisedRoute.totalTime > 0
        ? Math.round((optimisedRoute.stops.length / optimisedRoute.totalTime) * 3600)
        : 0

    return {
        naive: {
            totalDist: naiveRoute.totalDist.toFixed(1),
            totalTimeSec: Math.round(naiveRoute.totalTime),
            iph: naiveIph,
            aislesVisited: new Set(naiveRoute.stops.map(s => s.location.aisle)).size,
        },
        optimised: {
            totalDist: optimisedRoute.totalDist.toFixed(1),
            totalTimeSec: Math.round(optimisedRoute.totalTime),
            iph: optimIph,
            aislesVisited: new Set(optimisedRoute.stops.map(s => s.location.aisle)).size,
        },
        savings: {
            distMetres: distSaved.toFixed(1),
            distPercent: distPct,
            timeSec: Math.round(timeSaved),
            timePercent: timePct,
            iphGain: optimIph - naiveIph,
        },
    }
}
