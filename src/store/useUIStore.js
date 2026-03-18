import { create } from 'zustand'

export const useUIStore = create((set) => ({
    selectedShopperId: null,
    activePanel: 'STATS',
    showHeatmap: false,
    showLabels: false,
    showRouteComparison: false,
    activePage: 'SIMULATION',

    setSelectedShopper(id) { set({ selectedShopperId: id }) },
    setActivePanel(panel)  { set({ activePanel: panel }) },
    setActivePage(page)    { set({ activePage: page }) },
    toggleHeatmap()        { set(s => ({ showHeatmap: !s.showHeatmap })) },
    toggleLabels()         { set(s => ({ showLabels: !s.showLabels })) },
    toggleRouteComparison(){ set(s => ({ showRouteComparison: !s.showRouteComparison })) },
}))
