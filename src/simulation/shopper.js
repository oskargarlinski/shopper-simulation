import { SHOPPER_STATE } from '../constants/shopper.js'
import { SIM } from '../constants/sim.js'
import { SHOP_TYPE } from '../constants/store.js'
import { distanceBetween } from '../layout/locationUtils.js'
import { getCongestionSpeedMultiplier } from './congestion.js'

function makePickItem(product, quantity) {
    return {
        product,
        quantity,
        locationCode: product.locationCode,
        substitutedWith: null,
        wasOutOfStock: null,
        skipped: false,
        exception: false,
    }
}

let _shopperIdCounter = 1

export function createShopper(shopType, pickList, startLocation, options = {}) {
    const items = pickList.map(({ product, quantity }) => makePickItem(product, quantity))

    return {
        id: _shopperIdCounter++,
        shopType,
        state: SHOPPER_STATE.IDLE,

        currentLocation: startLocation,
        targetLocation: null,

        currentItem: null,
        nextLocation: null,

        items,
        currentItemIdx: 0,
        completedItems: [],

        // Stats
        itemsPicked: 0,
        distanceWalked: 0,
        timeElapsed: 0,
        startTime: null,
        exceptionsHit: 0,
        congestionWaitTime: 0,
        _walkFraction: 0,       // 0→1 interpolation between last pos and target

        // Trolley
        trolley: {
            capacity: options.trolleyCapacity ?? SIM.TROLLEY_CAPACITY,
            itemCount: 0,
            needsReturn: false,
            returnTrips: 0,
        },

        // Think time
        thinkTimeRemaining: 0,

        // Cold chain
        tempTimer: 0,            // seconds since last staging return (cold shoppers only)
        _coldReturn: false,      // returning due to temperature timeout

        // IPH history (sampled every IPH_SNAPSHOT_TICKS)
        iphHistory: [],

        _walkStartTime: null,
        _stateStartTime: null,
        _stagingLocation: startLocation,  // where to return to when trolley is full
    }
}

export function getIPH(shopper) {
    if (shopper.timeElapsed < 1) return 0
    return Math.round((shopper.itemsPicked / shopper.timeElapsed) * 3600)
}

export function getProgress(shopper) {
    if (shopper.items.length === 0) return 0
    return Math.round((shopper.currentItemIdx / shopper.items.length) * 100)
}

export function getRemainingItems(shopper) {
    return shopper.items.slice(shopper.currentItemIdx)
}

// ─── State transitions ───────────────────────────────────────────────────────

export function startShopper(shopper) {
    if (shopper.items.length === 0) {
        return { ...shopper, state: SHOPPER_STATE.COMPLETE }
    }

    const firstItem = shopper.items[0]
    const secondItem = shopper.items[1] || null

    return {
        ...shopper,
        state: SHOPPER_STATE.WALKING,
        startTime: 0,
        _walkStartTime: shopper.timeElapsed,
        _walkFrom: shopper.currentLocation,
        _walkFraction: 0,
        currentItem: firstItem,
        nextLocation: secondItem ? secondItem.locationCode : null,
        targetLocation: firstItem.locationCode,
    }
}

// Arrived at target item - enter THINKING before PICKING
export function arriveAtItem(shopper) {
    const item = shopper.currentItem
    if (!item) return shopper

    // Always enter THINKING first (shelf scan delay)
    const thinkTime = SIM.THINK_TIME_MIN_S + Math.random() * SIM.THINK_TIME_RANGE_S

    return {
        ...shopper,
        state: SHOPPER_STATE.THINKING,
        thinkTimeRemaining: thinkTime,
        _stateStartTime: shopper.timeElapsed,
    }
}

// Called when think time is complete - transition to PICKING or SUBSTITUTING
function finishThinking(shopper) {
    const item = shopper.currentItem
    if (!item) return shopper

    if (!item.product.inStock) {
        return {
            ...shopper,
            state: SHOPPER_STATE.SUBSTITUTING,
            _stateStartTime: shopper.timeElapsed,
        }
    }

    return {
        ...shopper,
        state: SHOPPER_STATE.PICKING,
        _stateStartTime: shopper.timeElapsed,
    }
}

// Called after a pick completes (or exception resolves)
export function completePick(shopper, substitutedProduct = null) {
    const item = { ...shopper.currentItem }
    if (substitutedProduct) {
        item.substitutedWith = substitutedProduct
        item.wasOutOfStock = true
    }

    // Roll for exception (before recording the item)
    if (Math.random() < SIM.EXCEPTION_CHANCE) {
        return {
            ...shopper,
            state: SHOPPER_STATE.EXCEPTION,
            _stateStartTime: shopper.timeElapsed,
            exceptionsHit: shopper.exceptionsHit + 1,
            _pendingItem: item,
            _pendingSubstitute: substitutedProduct,
        }
    }

    return advanceToNextItem(shopper, item)
}

// Actually records the completed item and moves to next
function advanceToNextItem(shopper, completedItem) {
    const nextIdx = shopper.currentItemIdx + 1
    const nextItem = shopper.items[nextIdx] || null
    const afterNext = shopper.items[nextIdx + 1] || null
    const completed = [...shopper.completedItems, completedItem]
    const newItemsPicked = shopper.itemsPicked + completedItem.quantity

    // Check trolley capacity
    const newTrolleyCount = shopper.trolley.itemCount + completedItem.quantity
    if (newTrolleyCount >= shopper.trolley.capacity) {
        // Must return to staging area
        return {
            ...shopper,
            state: SHOPPER_STATE.RETURNING,
            completedItems: completed,
            currentItem: nextItem,
            nextLocation: afterNext ? afterNext.locationCode : null,
            targetLocation: shopper._stagingLocation,
            itemsPicked: newItemsPicked,
            currentItemIdx: nextIdx,
            trolley: {
                ...shopper.trolley,
                itemCount: newTrolleyCount,
                needsReturn: true,
            },
            _walkStartTime: shopper.timeElapsed,
            _walkFrom: shopper.currentLocation,
            _walkFraction: 0,
        }
    }

    if (!nextItem) {
        return {
            ...shopper,
            state: SHOPPER_STATE.COMPLETE,
            completedItems: completed,
            currentItem: null,
            nextLocation: null,
            itemsPicked: newItemsPicked,
            currentItemIdx: nextIdx,
            trolley: { ...shopper.trolley, itemCount: newTrolleyCount },
        }
    }

    return {
        ...shopper,
        state: SHOPPER_STATE.WALKING,
        completedItems: completed,
        currentItem: nextItem,
        nextLocation: afterNext ? afterNext.locationCode : null,
        targetLocation: nextItem.locationCode,
        itemsPicked: newItemsPicked,
        currentItemIdx: nextIdx,
        trolley: { ...shopper.trolley, itemCount: newTrolleyCount },
        _walkStartTime: shopper.timeElapsed,
        _walkFrom: shopper.currentLocation,
        _walkFraction: 0,
    }
}

// ─── Tick ────────────────────────────────────────────────────────────────────

export function tickShopper(shopper, deltaSeconds, store, substituteMap, congestionMap) {
    if (shopper.state === SHOPPER_STATE.COMPLETE ||
        shopper.state === SHOPPER_STATE.IDLE) {
        return shopper
    }

    const newTime = shopper.timeElapsed + deltaSeconds

    // ─── Cold chain timeout ───────────────────────────────────────────────────
    const isColdShopper = shopper.shopType === SHOP_TYPE.CHILLED || shopper.shopType === SHOP_TYPE.FROZEN
    const isActiveState = shopper.state !== SHOPPER_STATE.RETURNING
    const newTempTimer = isColdShopper && isActiveState
        ? shopper.tempTimer + deltaSeconds
        : shopper.tempTimer

    if (isColdShopper && isActiveState && newTempTimer >= SIM.TEMP_TIMEOUT_S) {
        // Force return to staging to store cold food
        return {
            ...shopper,
            state: SHOPPER_STATE.RETURNING,
            timeElapsed: newTime,
            tempTimer: newTempTimer,
            _coldReturn: true,
            _walkStartTime: newTime,
            _walkFrom: shopper.currentLocation,
            _walkFraction: 0,
        }
    }

    if (shopper.state === SHOPPER_STATE.WALKING || shopper.state === SHOPPER_STATE.RETURNING) {
        const isReturning = shopper.state === SHOPPER_STATE.RETURNING
        const target = isReturning
            ? shopper._stagingLocation
            : shopper.currentItem?.product?.location

        if (!target) return { ...shopper, timeElapsed: newTime }

        const speedMultiplier = congestionMap
            ? getCongestionSpeedMultiplier(
                shopper.currentLocation.aisle,
                shopper.currentLocation.bay,
                congestionMap,
                shopper.id
            )
            : 1

        const effectiveSpeed = SIM.WALK_SPEED * speedMultiplier
        const timeWalking = newTime - shopper._walkStartTime
        const distCovered = timeWalking * effectiveSpeed
        const distToTarget = distanceBetween(shopper.currentLocation, target, store)

        const congestionWaitTime = speedMultiplier < 1
            ? shopper.congestionWaitTime + deltaSeconds * (1 - speedMultiplier)
            : shopper.congestionWaitTime

        const _walkFraction = distToTarget > 0 ? Math.min(1, distCovered / distToTarget) : 1

        if (distCovered >= distToTarget) {
            if (isReturning) {
                // Arrived at staging - reset trolley/temp and resume walking
                const nextItem = shopper.items[shopper.currentItemIdx] || null
                const afterNext = shopper.items[shopper.currentItemIdx + 1] || null

                if (!nextItem) {
                    return {
                        ...shopper,
                        state: SHOPPER_STATE.COMPLETE,
                        currentLocation: target,
                        distanceWalked: shopper.distanceWalked + distToTarget,
                        timeElapsed: newTime,
                        congestionWaitTime,
                        tempTimer: 0,
                        _coldReturn: false,
                        trolley: {
                            ...shopper.trolley,
                            itemCount: 0,
                            needsReturn: false,
                            returnTrips: shopper.trolley.returnTrips + 1,
                        },
                    }
                }

                return {
                    ...shopper,
                    state: SHOPPER_STATE.WALKING,
                    currentLocation: target,
                    targetLocation: nextItem.locationCode,
                    currentItem: nextItem,
                    nextLocation: afterNext ? afterNext.locationCode : null,
                    distanceWalked: shopper.distanceWalked + distToTarget,
                    timeElapsed: newTime,
                    congestionWaitTime,
                    tempTimer: 0,
                    _coldReturn: false,
                    trolley: {
                        ...shopper.trolley,
                        itemCount: 0,
                        needsReturn: false,
                        returnTrips: shopper.trolley.returnTrips + 1,
                    },
                    _walkStartTime: newTime,
                    _walkFrom: target,
                    _walkFraction: 0,
                }
            }

            return arriveAtItem({
                ...shopper,
                currentLocation: target,
                distanceWalked: shopper.distanceWalked + distToTarget,
                timeElapsed: newTime,
                congestionWaitTime,
                tempTimer: newTempTimer,
            })
        }

        return { ...shopper, timeElapsed: newTime, congestionWaitTime, _walkFraction, tempTimer: newTempTimer }
    }

    if (shopper.state === SHOPPER_STATE.THINKING) {
        const remaining = shopper.thinkTimeRemaining - deltaSeconds
        if (remaining <= 0) {
            return finishThinking({ ...shopper, thinkTimeRemaining: 0, timeElapsed: newTime, tempTimer: newTempTimer })
        }
        return { ...shopper, thinkTimeRemaining: remaining, timeElapsed: newTime, tempTimer: newTempTimer }
    }

    if (shopper.state === SHOPPER_STATE.PICKING) {
        const pickTime = shopper.currentItem.quantity > 1
            ? SIM.PICK_TIME_S + (shopper.currentItem.quantity - 1) * SIM.MULTI_PICK_TIME_S
            : SIM.PICK_TIME_S

        const timeAtState = newTime - shopper._stateStartTime
        if (timeAtState >= pickTime) {
            return completePick({ ...shopper, timeElapsed: newTime, tempTimer: newTempTimer })
        }
        return { ...shopper, timeElapsed: newTime, tempTimer: newTempTimer }
    }

    if (shopper.state === SHOPPER_STATE.SUBSTITUTING) {
        const timeAtState = newTime - shopper._stateStartTime
        if (timeAtState >= SIM.SUB_TIME_S) {
            const sub = findBestSubstitute(shopper.currentItem, substituteMap)
            return completePick({ ...shopper, timeElapsed: newTime, tempTimer: newTempTimer }, sub)
        }
        return { ...shopper, timeElapsed: newTime, tempTimer: newTempTimer }
    }

    if (shopper.state === SHOPPER_STATE.EXCEPTION) {
        const timeAtState = newTime - shopper._stateStartTime
        if (timeAtState >= SIM.EXCEPTION_PENALTY_S) {
            // Resolve exception - actually record the completed item
            return advanceToNextItem(
                { ...shopper, timeElapsed: newTime, tempTimer: newTempTimer },
                shopper._pendingItem || { ...shopper.currentItem, exception: true }
            )
        }
        return { ...shopper, timeElapsed: newTime, tempTimer: newTempTimer }
    }

    return { ...shopper, timeElapsed: newTime, tempTimer: newTempTimer }
}

function findBestSubstitute(item, substituteMap) {
    const subs = substituteMap.get(item.product.id) || []
    return subs[0] || null
}
