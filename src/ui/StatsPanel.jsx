import { SIM } from '../constants/sim.js'

export function StatsPanel({ stats, tick, sim }) {
    if (!stats) return <div style={styles.empty}>No simulation running</div>

    const iph = stats.teamIPH
    const iphPct = Math.min(100, (iph / SIM.TARGET_ITEMS_HOUR) * 100)

    const dailyTarget = sim?.dailyTarget ?? 0
    const cumulative = stats.cumulativeItemsPicked ?? stats.totalItemsPicked
    const dailyPct = dailyTarget > 0 ? Math.min(100, (cumulative / dailyTarget) * 100) : 0
    const totalRespawns = stats.totalRespawns ?? 0

    return (
        <div style={styles.panel}>
            <div style={styles.section}>
                <div style={styles.title}>Team Performance</div>
                <StatRow label="Team IPH" value={iph} unit="items/hr" highlight />
                <div style={styles.bar}>
                    <div style={{ ...styles.barFill, width: `${iphPct}%`, background: iphPct >= 100 ? '#10b981' : '#3b82f6' }} />
                </div>
                <div style={styles.barLabel}>Target: {SIM.TARGET_ITEMS_HOUR} items/hr</div>
            </div>

            {dailyTarget > 0 && (
                <div style={styles.section}>
                    <div style={styles.title}>Daily Target</div>
                    <StatRow label="Runs completed" value={totalRespawns} />
                    <StatRow label="Items today" value={`${cumulative.toLocaleString()} / ${dailyTarget.toLocaleString()}`} />
                    <div style={styles.bar}>
                        <div style={{ ...styles.barFill, width: `${dailyPct}%`, background: '#34d399' }} />
                    </div>
                    <div style={styles.barLabel}>{Math.round(dailyPct)}% of daily target</div>
                </div>
            )}

            <div style={styles.section}>
                <div style={styles.title}>This Run</div>
                <StatRow label="Shoppers" value={`${stats.completeShoppers} / ${stats.totalShoppers}`} />
                <StatRow label="Items picked" value={stats.totalItemsPicked} />
                <StatRow label="Distance walked" value={`${stats.totalDistanceM}m`} />
                <StatRow label="Elapsed" value={formatTime(stats.elapsedSec)} />
                <StatRow label="Tick" value={tick} />
            </div>

            <div style={styles.section}>
                <div style={styles.title}>Realism Events</div>
                <StatRow label="Exceptions" value={stats.totalExceptions} />
                <StatRow label="Congestion delay" value={`${stats.totalCongestionWaitSec}s`} />
            </div>

            <div style={styles.section}>
                <div style={styles.title}>Route Comparison</div>
                <StatRow label="Avg dist saved" value={`${stats.avgDistSavedM}m`} />
                <StatRow label="Avg IPH gain" value={stats.avgIPHGain} unit="items/hr" />
            </div>
        </div>
    )
}

function StatRow({ label, value, unit, highlight }) {
    return (
        <div style={styles.row}>
            <span style={styles.rowLabel}>{label}</span>
            <span style={{ ...styles.rowValue, ...(highlight ? styles.highlight : {}) }}>
                {value}{unit ? <span style={styles.unit}> {unit}</span> : null}
            </span>
        </div>
    )
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const styles = {
    panel: { padding: '12px', color: '#d1d5db', fontFamily: 'monospace', fontSize: '12px' },
    empty: { padding: '12px', color: '#4b5563', fontFamily: 'monospace', fontSize: '12px' },
    section: { marginBottom: '14px' },
    title: { color: '#6b7280', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '6px' },
    row: { display: 'flex', justifyContent: 'space-between', marginBottom: '3px' },
    rowLabel: { color: '#6b7280' },
    rowValue: { color: '#e5e7eb' },
    highlight: { color: '#34d399', fontWeight: 'bold' },
    unit: { color: '#6b7280', fontWeight: 'normal' },
    bar: { height: '4px', background: '#1f2937', borderRadius: '2px', marginTop: '4px', overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: '2px', transition: 'width 0.3s ease' },
    barLabel: { color: '#4b5563', fontSize: '10px', marginTop: '2px' },
}
