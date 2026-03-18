import { useRef } from 'react'
import { useEditorStore } from '../store/useEditorStore.js'
import { useSimStore } from '../store/useSimStore.js'
import { useUIStore } from '../store/useUIStore.js'
import { ZONE } from '../constants/store.js'
import { PRESETS } from '../layout/presets.js'

const ZONE_LABELS = {
    [ZONE.AMBIENT]: 'Ambient',
    [ZONE.CHILLED]: 'Chilled',
    [ZONE.FROZEN]:  'Frozen',
}

const ZONE_COLOURS = {
    [ZONE.AMBIENT]: '#f59e0b',
    [ZONE.CHILLED]: '#3b82f6',
    [ZONE.FROZEN]:  '#06b6d4',
}

const SIDE_LABELS = { left: 'L shelf', right: 'R shelf', both: 'Both' }

export function EditorToolbar({ selectedRow, onClearSelection }) {
    const {
        layout,
        activeZone,
        activeSide,
        setActiveZone,
        setActiveSide,
        setRowZone,
        loadPreset,
        loadLayout,
        newGrid,
    } = useEditorStore()

    const { build } = useSimStore()
    const { setActivePage } = useUIStore()
    const fileInputRef = useRef(null)

    function handleApplyZone() {
        if (selectedRow == null) return
        const cur = layout.zones[selectedRow] || { leftZone: ZONE.AMBIENT, rightZone: ZONE.AMBIENT }
        const leftZone  = activeSide !== 'right' ? activeZone : cur.leftZone
        const rightZone = activeSide !== 'left'  ? activeZone : cur.rightZone
        setRowZone(selectedRow, leftZone, rightZone)
    }

    function handleRunSimulation() {
        build(layout)
        setActivePage('SIMULATION')
    }

    function handleSave() {
        const json = JSON.stringify(layout, null, 2)
        const blob = new Blob([json], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'store-layout.json'
        a.click()
        URL.revokeObjectURL(url)
    }

    function handleLoad() { fileInputRef.current?.click() }

    function handleFileChange(e) {
        const file = e.target.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = (ev) => {
            try { loadLayout(JSON.parse(ev.target.result)) }
            catch { alert('Invalid layout JSON') }
        }
        reader.readAsText(file)
        e.target.value = ''
    }

    const currentZone = selectedRow != null ? layout.zones[selectedRow] : null

    return (
        <div style={styles.toolbar}>
            {/* Presets */}
            <div style={styles.group}>
                <span style={styles.label}>Preset:</span>
                {Object.entries(PRESETS).map(([key, preset]) => (
                    <button key={key} style={styles.btn} onClick={() => loadPreset(key)}>
                        {preset.label}
                    </button>
                ))}
                <button style={styles.btn} onClick={() => newGrid(20, 20)}>New</button>
            </div>

            <div style={styles.sep} />

            {/* Zone picker */}
            <div style={styles.group}>
                <span style={styles.label}>Zone:</span>
                {Object.values(ZONE).map(zone => (
                    <button
                        key={zone}
                        style={{
                            ...styles.btn,
                            borderColor: ZONE_COLOURS[zone],
                            color: activeZone === zone ? '#fff' : ZONE_COLOURS[zone],
                            background: activeZone === zone ? ZONE_COLOURS[zone] + '33' : 'transparent',
                        }}
                        onClick={() => setActiveZone(zone)}
                    >
                        {ZONE_LABELS[zone]}
                    </button>
                ))}
            </div>

            {/* Side picker */}
            <div style={styles.group}>
                <span style={styles.label}>Side:</span>
                {(['both', 'left', 'right']).map(side => (
                    <button
                        key={side}
                        style={{
                            ...styles.btn,
                            ...(activeSide === side ? { borderColor: '#6366f1', color: '#818cf8', background: '#6366f120' } : {}),
                        }}
                        onClick={() => setActiveSide(side)}
                    >
                        {SIDE_LABELS[side]}
                    </button>
                ))}
            </div>

            {/* Apply to selected row */}
            {selectedRow != null ? (
                <div style={styles.group}>
                    <div style={styles.rowInfo}>
                        <span style={{ color: '#9ca3af' }}>Row {selectedRow + 1}</span>
                        {currentZone && (
                            <span style={{ color: '#4b5563', fontSize: '10px' }}>
                                L:
                                <span style={{ color: ZONE_COLOURS[currentZone.leftZone], marginLeft: '2px' }}>
                                    {ZONE_LABELS[currentZone.leftZone]}
                                </span>
                                {' '}R:
                                <span style={{ color: ZONE_COLOURS[currentZone.rightZone], marginLeft: '2px' }}>
                                    {ZONE_LABELS[currentZone.rightZone]}
                                </span>
                            </span>
                        )}
                    </div>
                    <button style={{ ...styles.btn, borderColor: '#6366f1', color: '#818cf8' }} onClick={handleApplyZone}>
                        Apply
                    </button>
                    <button style={{ ...styles.btn, color: '#4b5563' }} onClick={() => onClearSelection?.()}>
                        ✕
                    </button>
                </div>
            ) : (
                <div style={styles.group}>
                    <span style={{ color: '#374151', fontSize: '11px' }}>← click row number to select</span>
                </div>
            )}

            <div style={{ flex: 1 }} />

            {/* Save / Load */}
            <div style={styles.group}>
                <button style={styles.btn} onClick={handleSave}>Save JSON</button>
                <button style={styles.btn} onClick={handleLoad}>Load JSON</button>
                <input ref={fileInputRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleFileChange} />
            </div>

            {/* Run */}
            <div style={styles.group}>
                <button style={{ ...styles.btn, borderColor: '#10b981', color: '#34d399' }} onClick={handleRunSimulation}>
                    Run Simulation →
                </button>
            </div>
        </div>
    )
}

const styles = {
    toolbar: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        padding: '10px 16px',
        background: '#111827',
        borderBottom: '1px solid #1f2937',
        alignItems: 'center',
    },
    group: {
        display: 'flex',
        gap: '5px',
        alignItems: 'center',
    },
    sep: {
        width: '1px',
        height: '20px',
        background: '#1f2937',
    },
    label: {
        color: '#6b7280',
        fontSize: '11px',
    },
    rowInfo: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1px',
        fontSize: '11px',
        fontFamily: 'monospace',
        padding: '2px 6px',
        background: '#161f2e',
        borderRadius: '4px',
        border: '1px solid #1f2937',
    },
    btn: {
        padding: '4px 10px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '4px',
        color: '#9ca3af',
        fontSize: '11px',
        cursor: 'pointer',
        fontFamily: 'monospace',
    },
}
