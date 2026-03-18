import { useEffect, useState, useRef } from 'react'
import { useSimStore } from './store/useSimStore.js'
import { useEditorStore } from './store/useEditorStore.js'
import { useUIStore } from './store/useUIStore.js'
import { StoreCanvas } from './canvas/StoreCanvas.jsx'
import { ShopperInspector } from './ui/ShopperInspector.jsx'
import { CompletionModal } from './ui/CompletionModal.jsx'
import { GridEditor } from './editor/GridEditor.jsx'
import { EditorToolbar } from './editor/EditorToolbar.jsx'
import { StatsPanel } from './ui/StatsPanel.jsx'
import { ShopperPanel } from './ui/ShopperPanel.jsx'
import { SimSettings } from './ui/SimSettings.jsx'
import { SpeedControl } from './ui/SpeedControl.jsx'
import { IPHChart } from './ui/IPHChart.jsx'
import { MetricsExport } from './ui/MetricsExport.jsx'
import { AboutModal } from './ui/AboutModal.jsx'
import { PRESETS } from './layout/presets.js'

export default function App() {
    const { sim, stats, running, start, pause, reset, build } = useSimStore()
    const { layout } = useEditorStore()
    const {
        activePage, setActivePage,
        selectedShopperId, setSelectedShopper,
        showHeatmap, toggleHeatmap,
        showLabels, toggleLabels,
        showRouteComparison, toggleRouteComparison,
        activePanel, setActivePanel,
    } = useUIStore()

    const containerRef = useRef(null)
    const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 })
    const [editorSelectedRow, setEditorSelectedRow] = useState(null)
    const [showAbout, setShowAbout] = useState(false)

    // Auto-build with the default preset on first load
    useEffect(() => {
        build(PRESETS.medium.layout)
    }, [])

    // Measure canvas container
    useEffect(() => {
        function measure() {
            if (!containerRef.current) return
            const { width, height } = containerRef.current.getBoundingClientRect()
            setCanvasSize({ width: Math.max(400, width), height: Math.max(300, height) })
        }
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])

    const isSimPage = activePage === 'SIMULATION'
    const isEditorPage = activePage === 'EDITOR'

    // Resolve the full entry for the selected shopper
    const selectedShopperEntry = selectedShopperId != null
        ? sim?.shoppers?.find(e => e.shopper.id === selectedShopperId) ?? null
        : null

    const dailyMet = sim?.dailyTarget > 0
        ? stats && (stats.cumulativeItemsPicked ?? stats.totalItemsPicked) >= sim.dailyTarget
        : stats && stats.totalShoppers > 0 && stats.completeShoppers === stats.totalShoppers
    const allComplete = !running && !!dailyMet

    return (
        <div style={styles.root}>
            {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
            {/* Topbar */}
            <div style={styles.topbar}>
                <span style={styles.logo}>Shopper Simulation 2</span>

                <div style={styles.navBtns}>
                    <button
                        style={{ ...styles.navBtn, ...(isSimPage ? styles.navBtnActive : {}) }}
                        onClick={() => setActivePage('SIMULATION')}
                    >
                        Simulation
                    </button>
                    <button
                        style={{ ...styles.navBtn, ...(isEditorPage ? styles.navBtnActive : {}) }}
                        onClick={() => setActivePage('EDITOR')}
                    >
                        Store Editor
                    </button>
                </div>

                {isSimPage && (
                    <div style={styles.controls}>
                        <SpeedControl />
                        <button
                            style={{ ...styles.ctrlBtn, borderColor: running ? '#ef4444' : '#10b981', color: running ? '#f87171' : '#34d399' }}
                            onClick={running ? pause : start}
                        >
                            {running ? '⏸ Pause' : '▶ Play'}
                        </button>
                        <button style={styles.ctrlBtn} onClick={reset}>↺ Reset</button>
                        <button
                            style={{ ...styles.ctrlBtn, ...(showHeatmap ? { borderColor: '#f59e0b', color: '#fbbf24' } : {}) }}
                            onClick={toggleHeatmap}
                        >
                            Heatmap
                        </button>
                        <button
                            style={{ ...styles.ctrlBtn, ...(showLabels ? { borderColor: '#60a5fa', color: '#93c5fd' } : {}) }}
                            onClick={toggleLabels}
                        >
                            Labels
                        </button>
                        {selectedShopperId != null && (
                            <button
                                style={{ ...styles.ctrlBtn, ...(showRouteComparison ? { borderColor: '#a78bfa', color: '#c4b5fd' } : {}) }}
                                onClick={toggleRouteComparison}
                            >
                                Compare Routes
                            </button>
                        )}
                    </div>
                )}

                <button style={styles.aboutBtn} onClick={() => setShowAbout(true)}>?</button>
                {sim && <span style={styles.tick}>tick {sim.tick}</span>}
            </div>

            {/* Simulation page */}
            {isSimPage && (
                <div style={styles.body}>
                    {/* Canvas */}
                    <div style={styles.canvasWrap} ref={containerRef}>
                        <StoreCanvas
                            store={sim?.store}
                            shoppers={sim?.shoppers || []}
                            heatmap={sim?.heatmap}
                            showHeatmap={showHeatmap}
                            onSelectShopper={setSelectedShopper}
                            selectedShopperId={selectedShopperId}
                            selectedShopperEntry={selectedShopperEntry}
                            showLabels={showLabels}
                            showRouteComparison={showRouteComparison}
                            width={canvasSize.width}
                            height={canvasSize.height}
                        />
                        {/* Shopper inspector overlay */}
                        <ShopperInspector
                            shopperEntry={selectedShopperEntry}
                            onClose={() => setSelectedShopper(null)}
                        />
                        {/* Completion modal */}
                        <CompletionModal stats={allComplete ? stats : null} dailyTarget={sim?.dailyTarget} onReset={reset} />
                    </div>

                    {/* Sidebar */}
                    <div style={styles.sidebar}>
                        {/* Panel tabs */}
                        <div style={styles.tabs}>
                            {['STATS', 'SHOPPERS', 'SETTINGS'].map(tab => (
                                <button
                                    key={tab}
                                    style={{ ...styles.tab, ...(activePanel === tab ? styles.tabActive : {}) }}
                                    onClick={() => setActivePanel(tab)}
                                >
                                    {tab}
                                </button>
                            ))}
                            <div style={{ flex: 1 }} />
                            <MetricsExport perShopper={stats?.perShopper} />
                        </div>

                        <div style={styles.sidebarContent}>
                            {activePanel === 'STATS' && (
                                <>
                                    <StatsPanel stats={stats} tick={sim?.tick || 0} sim={sim} />
                                    <IPHChart iphHistory={sim?.iphHistory || []} />
                                </>
                            )}
                            {activePanel === 'SHOPPERS' && (
                                <ShopperPanel perShopper={stats?.perShopper} />
                            )}
                            {activePanel === 'SETTINGS' && (
                                <SimSettings />
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Editor page */}
            {isEditorPage && (
                <div style={styles.editorBody}>
                    <EditorToolbar
                        selectedRow={editorSelectedRow}
                        onClearSelection={() => setEditorSelectedRow(null)}
                    />
                    <div style={styles.editorCanvas}>
                        <GridEditor
                            width={900}
                            height={700}
                            selectedRow={editorSelectedRow}
                            onSelectRow={setEditorSelectedRow}
                        />
                        <div style={styles.editorHelp}>
                            <p>Click + drag to paint bays</p>
                            <p>Select a row by clicking the row number, then use toolbar to set zone</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

const styles = {
    root: {
        width: '100vw',
        height: '100vh',
        background: '#080a0d',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: 'monospace',
        color: '#d1d5db',
    },
    topbar: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '8px 16px',
        background: '#111827',
        borderBottom: '1px solid #1f2937',
        flexShrink: 0,
        flexWrap: 'wrap',
    },
    logo: {
        color: '#34d399',
        fontWeight: 'bold',
        fontSize: '14px',
        letterSpacing: '0.05em',
    },
    navBtns: { display: 'flex', gap: '4px' },
    navBtn: {
        padding: '4px 12px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '4px',
        color: '#6b7280',
        fontSize: '12px',
        cursor: 'pointer',
    },
    navBtnActive: {
        borderColor: '#34d399',
        color: '#34d399',
        background: '#10b98118',
    },
    controls: { display: 'flex', gap: '8px', alignItems: 'center', marginLeft: '8px' },
    ctrlBtn: {
        padding: '4px 10px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '4px',
        color: '#9ca3af',
        fontSize: '12px',
        cursor: 'pointer',
    },
    aboutBtn: {
        marginLeft: 'auto',
        padding: '3px 8px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '50%',
        color: '#4b5563',
        fontSize: '12px',
        cursor: 'pointer',
        fontFamily: 'monospace',
        width: '24px',
        height: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tick: { color: '#374151', fontSize: '11px' },
    body: {
        display: 'flex',
        flex: 1,
        overflow: 'hidden',
    },
    canvasWrap: {
        flex: 1,
        overflow: 'hidden',
        position: 'relative',
    },
    sidebar: {
        width: '260px',
        flexShrink: 0,
        background: '#0d1117',
        borderLeft: '1px solid #1f2937',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    tabs: {
        display: 'flex',
        borderBottom: '1px solid #1f2937',
        padding: '4px 8px',
        gap: '4px',
        alignItems: 'center',
        flexShrink: 0,
    },
    tab: {
        padding: '3px 8px',
        background: 'transparent',
        border: '1px solid #1f2937',
        borderRadius: '3px',
        color: '#4b5563',
        fontSize: '10px',
        cursor: 'pointer',
        letterSpacing: '0.05em',
    },
    tabActive: {
        borderColor: '#374151',
        color: '#9ca3af',
    },
    sidebarContent: {
        flex: 1,
        overflowY: 'auto',
    },
    editorBody: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    editorCanvas: {
        flex: 1,
        overflow: 'auto',
        padding: '16px',
        display: 'flex',
        gap: '16px',
    },
    editorHelp: {
        color: '#4b5563',
        fontSize: '11px',
        lineHeight: 1.8,
    },
}
