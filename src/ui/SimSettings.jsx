import { useSimStore } from '../store/useSimStore.js'
import { useEditorStore } from '../store/useEditorStore.js'

function NumInput({ label, value, min, max, onChange, placeholder, unit }) {
    return (
        <div style={styles.row}>
            <span style={styles.label}>{label}</span>
            <div style={styles.inputRight}>
                <input
                    type="number"
                    min={min}
                    max={max}
                    value={value ?? ''}
                    placeholder={placeholder ?? ''}
                    onChange={e => {
                        const raw = e.target.value
                        if (raw === '') { onChange(null); return }
                        const v = Math.max(min, Math.min(max, parseInt(raw) || min))
                        onChange(v)
                    }}
                    style={styles.input}
                />
                {unit && <span style={styles.unit}>{unit}</span>}
            </div>
        </div>
    )
}

export function SimSettings() {
    const { simConfig, setSimConfig, build, sim } = useSimStore()
    const { layout } = useEditorStore()

    const derived = sim?.store?.config?.shoppers
    const totalShoppers = simConfig.totalPickersOverride ?? (derived?.total ?? 1)

    const autoItems = Math.min(200, Math.ceil(simConfig.dailyTarget / Math.max(1, totalShoppers)))
    const autoMin = Math.max(5, Math.round(autoItems * 0.7))
    const autoMax = Math.min(200, Math.round(autoItems * 1.3))
    const effectiveMin = simConfig.itemsMinOverride ?? autoMin
    const effectiveMax = simConfig.itemsMaxOverride ?? autoMax
    const effectiveMid = Math.round((effectiveMin + effectiveMax) / 2)
    const estimatedRuns = Math.ceil(simConfig.dailyTarget / Math.max(1, effectiveMid * totalShoppers))

    return (
        <div style={styles.panel}>

            {/* Daily target */}
            <div style={styles.section}>
                <div style={styles.sectionTitle}>Daily Pick Target</div>
                <NumInput
                    label="Total items / day"
                    value={simConfig.dailyTarget}
                    min={100}
                    max={50000}
                    unit="items"
                    onChange={v => setSimConfig({ dailyTarget: v ?? 15000 })}
                />
                <div style={styles.derived}>
                    <span style={styles.derivedLabel}>Team size</span>
                    <span style={styles.derivedVal}>{totalShoppers} pickers</span>
                </div>
                <div style={styles.derived}>
                    <span style={styles.derivedLabel}>Per picker / run</span>
                    <span style={styles.derivedVal}>
                        {effectiveMin}–{effectiveMax} items
                        {simConfig.itemsMinOverride == null && simConfig.itemsMaxOverride == null && (
                            <span style={styles.auto}> (auto)</span>
                        )}
                    </span>
                </div>
                <div style={styles.derived}>
                    <span style={styles.derivedLabel}>Est. runs to clear</span>
                    <span style={{ ...styles.derivedVal, color: '#34d399' }}>{estimatedRuns}×</span>
                </div>
            </div>

            {/* Items per picker range */}
            <div style={styles.section}>
                <div style={styles.sectionTitle}>Items per Picker (range)</div>
                <div style={styles.hint}>Each picker gets a random count in this range. Blank = auto.</div>
                {[
                    { key: 'itemsMinOverride', label: 'Min', auto: autoMin },
                    { key: 'itemsMaxOverride', label: 'Max', auto: autoMax },
                ].map(({ key, label, auto }) => (
                    <div key={key} style={styles.row}>
                        <span style={styles.label}>{label} items</span>
                        <div style={styles.inputRight}>
                            <input
                                type="number"
                                min={0}
                                max={200}
                                value={simConfig[key] ?? ''}
                                placeholder={String(auto)}
                                onChange={e => {
                                    const raw = e.target.value
                                    setSimConfig({ [key]: raw === '' ? null : Math.max(0, Math.min(200, parseInt(raw) || 0)) })
                                }}
                                style={styles.input}
                            />
                            {simConfig[key] != null && (
                                <button style={styles.clearBtn} onClick={() => setSimConfig({ [key]: null })}>✕</button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Trolley */}
            <div style={styles.section}>
                <div style={styles.sectionTitle}>Trolley</div>
                <NumInput
                    label="Capacity"
                    value={simConfig.trolleyCapacity}
                    min={20}
                    max={500}
                    unit="units"
                    onChange={v => setSimConfig({ trolleyCapacity: v ?? 150 })}
                />
            </div>

            {/* Total pickers */}
            <div style={styles.section}>
                <div style={styles.sectionTitle}>Total Pickers</div>
                <div style={styles.hint}>Zone is randomly assigned each run. Blank = auto.</div>
                <div style={styles.row}>
                    <span style={styles.label}>Pickers</span>
                    <div style={styles.inputRight}>
                        <input
                            type="number"
                            min={1}
                            max={50}
                            value={simConfig.totalPickersOverride ?? ''}
                            placeholder={derived ? String(derived.total) : 'auto'}
                            onChange={e => {
                                const raw = e.target.value
                                setSimConfig({ totalPickersOverride: raw === '' ? null : Math.max(1, Math.min(50, parseInt(raw) || 1)) })
                            }}
                            style={styles.input}
                        />
                        {simConfig.totalPickersOverride != null && (
                            <button style={styles.clearBtn} onClick={() => setSimConfig({ totalPickersOverride: null })}>✕</button>
                        )}
                    </div>
                </div>
            </div>

            <button style={styles.rebuildBtn} onClick={() => layout && build(layout)}>
                ↺ Rebuild Simulation
            </button>
        </div>
    )
}

const styles = {
    panel: {
        padding: '12px',
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#9ca3af',
    },
    section: { marginBottom: '16px' },
    sectionTitle: {
        color: '#6b7280',
        fontSize: '10px',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        marginBottom: '8px',
        borderBottom: '1px solid #1f2937',
        paddingBottom: '4px',
    },
    hint: { color: '#374151', fontSize: '10px', marginBottom: '6px' },
    row: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '5px',
    },
    label: { color: '#6b7280', flexShrink: 0 },
    inputRight: { display: 'flex', alignItems: 'center', gap: '5px' },
    input: {
        width: '62px',
        padding: '3px 6px',
        background: '#111827',
        border: '1px solid #374151',
        borderRadius: '3px',
        color: '#d1d5db',
        fontSize: '11px',
        fontFamily: 'monospace',
        textAlign: 'right',
    },
    unit: { color: '#4b5563', fontSize: '10px' },
    clearBtn: {
        background: 'none',
        border: '1px solid #374151',
        borderRadius: '3px',
        color: '#4b5563',
        cursor: 'pointer',
        padding: '2px 5px',
        fontSize: '10px',
        fontFamily: 'monospace',
    },
    derived: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '3px',
        paddingLeft: '2px',
    },
    derivedLabel: { color: '#374151' },
    derivedVal: { color: '#6b7280' },
    auto: { color: '#374151' },
    rebuildBtn: {
        width: '100%',
        padding: '7px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '4px',
        color: '#9ca3af',
        fontSize: '11px',
        cursor: 'pointer',
        fontFamily: 'monospace',
        marginTop: '4px',
    },
}
