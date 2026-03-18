function fmt(seconds) {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${String(s).padStart(2, '0')}`
}

function Stat({ label, value, accent }) {
    return (
        <div style={styles.stat}>
            <span style={styles.statLabel}>{label}</span>
            <span style={{ ...styles.statValue, ...(accent ? { color: accent } : {}) }}>{value}</span>
        </div>
    )
}

export function CompletionModal({ stats, dailyTarget, onReset }) {
    if (!stats || stats.totalShoppers === 0 || stats.completeShoppers < stats.totalShoppers) return null

    const iphAccent = stats.teamIPH >= 200 ? '#34d399' : stats.teamIPH >= 150 ? '#fbbf24' : '#f87171'
    const picked = stats.cumulativeItemsPicked ?? stats.totalItemsPicked
    const target = dailyTarget ?? 0
    const pct = target > 0 ? Math.min(100, Math.round((picked / target) * 100)) : null
    const totalRespawns = stats.totalRespawns ?? 0

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <div style={styles.title}>Day Complete</div>
                <div style={styles.subtitle}>{totalRespawns} picker runs · {stats.totalShoppers} pickers</div>

                {pct !== null && (
                    <div style={styles.progressWrap}>
                        <div style={styles.progressHeader}>
                            <span style={styles.progressLabel}>Daily target progress</span>
                            <span style={styles.progressFrac}>
                                {picked.toLocaleString()} / {target.toLocaleString()} items
                                <span style={{ color: '#6b7280' }}> ({pct}%)</span>
                            </span>
                        </div>
                        <div style={styles.progressTrack}>
                            <div style={{ ...styles.progressBar, width: `${pct}%` }} />
                        </div>
                        <div style={{ ...styles.progressNote, color: '#34d399' }}>Daily target reached!</div>
                    </div>
                )}

                <div style={styles.grid}>
                    <Stat label="Elapsed time"       value={fmt(stats.elapsedSec)} />
                    <Stat label="Team avg IPH"       value={stats.teamIPH}         accent={iphAccent} />
                    <Stat label="Items picked"       value={picked.toLocaleString()} />
                    <Stat label="Total distance"     value={`${stats.totalDistanceM} m`} />
                    <Stat label="Exceptions"         value={stats.totalExceptions}  accent={stats.totalExceptions > 0 ? '#ef4444' : '#6b7280'} />
                    <Stat label="Congestion lost"    value={`${stats.totalCongestionWaitSec}s`} />
                    <Stat label="Avg dist saved"     value={`${stats.avgDistSavedM} m`} accent="#34d399" />
                    <Stat label="Avg IPH gain"       value={`+${stats.avgIPHGain}`}     accent="#34d399" />
                </div>

                <button style={styles.btn} onClick={onReset}>↺ Run Again</button>
            </div>
        </div>
    )
}

const styles = {
    overlay: {
        position: 'absolute',
        inset: 0,
        background: 'rgba(0,0,0,0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
        pointerEvents: 'auto',
    },
    modal: {
        background: '#0d1117',
        border: '1px solid #1f2937',
        borderRadius: '8px',
        padding: '28px 32px',
        minWidth: '300px',
        fontFamily: 'monospace',
        color: '#d1d5db',
        textAlign: 'center',
    },
    title: {
        fontSize: '18px',
        fontWeight: 'bold',
        color: '#34d399',
        marginBottom: '4px',
        letterSpacing: '0.05em',
    },
    subtitle: {
        fontSize: '11px',
        color: '#4b5563',
        marginBottom: '20px',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '8px 24px',
        marginBottom: '24px',
        textAlign: 'left',
    },
    stat: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
    },
    statLabel: {
        fontSize: '10px',
        color: '#4b5563',
    },
    statValue: {
        fontSize: '15px',
        color: '#9ca3af',
    },
    progressWrap: {
        marginBottom: '20px',
        textAlign: 'left',
    },
    progressHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: '6px',
    },
    progressLabel: {
        fontSize: '10px',
        color: '#4b5563',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
    },
    progressFrac: {
        fontSize: '11px',
        color: '#9ca3af',
    },
    progressTrack: {
        height: '6px',
        background: '#1f2937',
        borderRadius: '3px',
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        background: '#34d399',
        borderRadius: '3px',
        transition: 'width 0.3s',
    },
    progressNote: {
        fontSize: '10px',
        color: '#4b5563',
        marginTop: '4px',
        textAlign: 'right',
    },
    btn: {
        padding: '8px 24px',
        background: 'transparent',
        border: '1px solid #10b981',
        borderRadius: '4px',
        color: '#34d399',
        fontSize: '13px',
        cursor: 'pointer',
        fontFamily: 'monospace',
        letterSpacing: '0.05em',
    },
}
