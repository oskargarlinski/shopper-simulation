import { create } from 'zustand'
import { ZONE } from '../constants/store.js'
import { createEmptyGrid } from '../layout/storeModel.js'
import { PRESETS } from '../layout/presets.js'

export const useEditorStore = create((set, get) => ({
    layout: PRESETS.medium.layout,
    activeZone: ZONE.AMBIENT,
    activeSide: 'both',    // 'left' | 'right' | 'both'
    isDragging: false,

    setCell(row, col, active) {
        set(state => {
            const cells = state.layout.cells.map((r, ri) =>
                ri === row ? r.map((c, ci) => ci === col ? active : c) : r
            )
            return { layout: { ...state.layout, cells } }
        })
    },

    // Paint a range of cells in a row
    paintRow(row, colStart, colEnd) {
        set(state => {
            const cells = state.layout.cells.map((r, ri) => {
                if (ri !== row) return r
                return r.map((c, ci) => ci >= colStart && ci <= colEnd ? true : c)
            })
            return { layout: { ...state.layout, cells } }
        })
    },

    setAisleLength(row, numBays) {
        set(state => {
            const cells = state.layout.cells.map((r, ri) => {
                if (ri !== row) return r
                return r.map((_, ci) => ci < numBays)
            })
            return { layout: { ...state.layout, cells } }
        })
    },

    setRowZone(row, leftZone, rightZone) {
        set(state => {
            const zones = state.layout.zones.map((z, zi) =>
                zi === row ? { leftZone, rightZone } : z
            )
            return { layout: { ...state.layout, zones } }
        })
    },

    setActiveZone(zone) {
        set({ activeZone: zone })
    },

    setActiveSide(side) {
        set({ activeSide: side })
    },

    setIsDragging(val) {
        set({ isDragging: val })
    },

    loadPreset(key) {
        const preset = PRESETS[key]
        if (preset) set({ layout: preset.layout })
    },

    loadLayout(layout) {
        set({ layout })
    },

    newGrid(rows = 20, cols = 20) {
        set({ layout: createEmptyGrid(rows, cols) })
    },
}))
