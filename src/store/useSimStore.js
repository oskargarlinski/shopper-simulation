import { create } from 'zustand'
import { tickSimulator, createSimulator, respawnSingleShopper, getSimStats } from '../simulation/simulator.js'
import { generateProducts } from '../layout/productGenerator.js'
import { gridToStore, annotateAislePositions } from '../layout/storeModel.js'
import { SIM } from '../constants/sim.js'

export const useSimStore = create((set, get) => ({
    layout: null,
    store: null,
    substituteMap: null,
    sim: null,
    stats: null,
    running: false,
    speedMultiplier: 1,
    _intervalId: null,

    simConfig: {
        dailyTarget: 15000,              // total items to pick today
        itemsMinOverride: null,          // null = auto (70% of auto target)
        itemsMaxOverride: null,          // null = auto (130% of auto target, capped 200)
        trolleyCapacity: 150,
        totalPickersOverride: null,      // null = auto-derive from store size
    },

    setSimConfig(updates) {
        set(state => ({ simConfig: { ...state.simConfig, ...updates } }))
    },

    // Build the simulation from a GridLayout
    build(layout) {
        const store = gridToStore(layout)
        annotateAislePositions(store)   // add bank + colIdx for accurate distance calculation
        const { substituteMap } = generateProducts(store)

        const { simConfig } = get()
        const derived = store.config.shoppers
        const totalShoppers = simConfig.totalPickersOverride ?? derived.total

        // Derive items per shopper range from daily target if not overridden
        const autoItems = Math.min(200, Math.ceil(simConfig.dailyTarget / Math.max(1, totalShoppers)))
        const autoMin = Math.max(5, Math.round(autoItems * 0.7))
        const autoMax = Math.min(200, Math.round(autoItems * 1.3))
        const itemsMin = simConfig.itemsMinOverride ?? autoMin
        const itemsMax = simConfig.itemsMaxOverride ?? autoMax

        const finalConfig = {
            totalShoppers,
            itemsMin,
            itemsMax,
            trolleyCapacity: simConfig.trolleyCapacity,
            dailyTarget: simConfig.dailyTarget,
        }

        const sim = createSimulator(store, substituteMap, finalConfig)
        sim.dailyTarget = simConfig.dailyTarget
        sim.itemsMin = itemsMin
        sim.itemsMax = itemsMax
        const stats = getSimStats(sim)

        set({
            layout,
            store,
            substituteMap,
            sim,
            stats,
            running: false,
        })
    },

    start() {
        const { running, _intervalId } = get()
        if (running) return

        const id = setInterval(() => {
            const { sim, speedMultiplier } = get()
            if (!sim) return

            // For >1x speed: call tick multiple times per interval
            // For 0.5x: pass delta = 0.5
            const iterations = speedMultiplier >= 1 ? Math.round(speedMultiplier) : 1
            const delta = speedMultiplier < 1 ? speedMultiplier : 1

            let newSim = sim
            for (let i = 0; i < iterations; i++) {
                newSim = tickSimulator(newSim, delta)
            }

            // Respawn individual shoppers as they complete, until daily target is met
            const dailyTarget = newSim.dailyTarget || 0
            let activeSim = newSim

            if (dailyTarget > 0) {
                for (let i = 0; i < activeSim.shoppers.length; i++) {
                    if (activeSim.shoppers[i].shopper.state === 'COMPLETE') {
                        const grandTotal = activeSim.cumulativeItemsPicked
                            + activeSim.shoppers.reduce((n, e) => n + e.shopper.itemsPicked, 0)
                        if (grandTotal < dailyTarget) {
                            activeSim = respawnSingleShopper(activeSim, i)
                        }
                    }
                }
            }

            const stats = getSimStats(activeSim)
            const allComplete = activeSim.shoppers.every(e => e.shopper.state === 'COMPLETE')
            set({ sim: activeSim, stats })

            if (allComplete) {
                get().pause()
            }
        }, SIM.TICK_MS)

        set({ running: true, _intervalId: id })
    },

    pause() {
        const { _intervalId } = get()
        if (_intervalId) clearInterval(_intervalId)
        set({ running: false, _intervalId: null })
    },

    reset() {
        const { layout } = get()
        get().pause()
        if (layout) get().build(layout)
    },

    setSpeed(multiplier) {
        const { running } = get()
        if (running) {
            get().pause()
            set({ speedMultiplier: multiplier })
            get().start()
        } else {
            set({ speedMultiplier: multiplier })
        }
    },
}))
