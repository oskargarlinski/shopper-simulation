import { SHOPPER_STATE } from '../constants/shopper.js'
import { getIPH, getProgress } from '../simulation/shopper.js'

const STATE_COLOR = {
    [SHOPPER_STATE.WALKING]:     '#34d399',
    [SHOPPER_STATE.THINKING]:    '#fbbf24',
    [SHOPPER_STATE.PICKING]:     '#a78bfa',
    [SHOPPER_STATE.SUBSTITUTING]:'#f59e0b',
    [SHOPPER_STATE.RETURNING]:   '#60a5fa',
    [SHOPPER_STATE.EXCEPTION]:   '#ef4444',
    [SHOPPER_STATE.COMPLETE]:    '#6b7280',
    [SHOPPER_STATE.IDLE]:        '#4b5563',
    [SHOPPER_STATE.WAITING]:     '#9ca3af',
}

const ZONE_COLOR = {
    AMBIENT: '#f59e0b',
    CHILLED: '#3b82f6',
    FROZEN:  '#06b6d4',
}

function fmt(seconds) {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${String(s).padStart(2, '0')}`
}

function Bar({ pct, color }) {
    return (
        <div style={styles.barWrap}>
            <div style={{ ...styles.bar, width: `${Math.min(100, pct)}%`, background: color }} />
        </div>
    )
}

function Row({ label, children }) {
    return (
        <div style={styles.statRow}>
            <span style={styles.label}>{label}</span>
            <span style={styles.val}>{children}</span>
        </div>
    )
}

function BarRow({ label, pct, color, right }) {
    return (
        <div style={styles.barRow}>
            <span style={styles.label}>{label}</span>
            <Bar pct={pct} color={color} />
            <span style={styles.val}>{right}</span>
        </div>
    )
}

export function ShopperInspector({ shopperEntry, onClose }) {
    if (!shopperEntry) return null
    const { shopper: s, comparison } = shopperEntry

    const iph = getIPH(s)
    const progress = getProgress(s)
    const isCold = s.shopType === 'CHILLED' || s.shopType === 'FROZEN'
    const tempPct = isCold ? (s.tempTimer / 1800) * 100 : 0
    const zoneColor = ZONE_COLOR[s.shopType] || '#9ca3af'
    const stateColor = STATE_COLOR[s.state] || '#9ca3af'
    const trolleyPct = (s.trolley.itemCount / s.trolley.capacity) * 100
    const iphColor = iph >= 200 ? '#34d399' : iph >= 150 ? '#fbbf24' : '#f87171'

    return (
        <div style={styles.panel}>
            {/* Header */}
            <div style={styles.header}>
                <div style={styles.identity}>
                    <span style={{ color: zoneColor, fontWeight: 'bold', fontSize: '13px' }}>
                        Shopper #{s.id}
                    </span>
                    <span style={{ color: '#4b5563', fontSize: '10px' }}>{s.shopType}</span>
                </div>
                <button style={styles.close} onClick={onClose}>✕</button>
            </div>

            {/* State */}
            <div style={{ color: stateColor, fontSize: '10px', letterSpacing: '0.08em', marginBottom: '8px' }}>
                {s.state}
                {s._coldReturn && <span style={{ color: '#06b6d4', marginLeft: '6px' }}>• temp return</span>}
            </div>

            {/* Current item */}
            {s.currentItem && (
                <div style={styles.currentItem}>
                    <span style={styles.label}>Picking</span>
                    <span style={{ color: '#c4b5fd', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.currentItem.product.name}
                    </span>
                </div>
            )}

            <div style={styles.divider} />

            {/* Progress */}
            <BarRow
                label="Progress"
                pct={progress}
                color={zoneColor}
                right={`${s.currentItemIdx}/${s.items.length}`}
            />

            {/* Trolley */}
            <BarRow
                label="Trolley"
                pct={trolleyPct}
                color="#60a5fa"
                right={`${s.trolley.itemCount}/${s.trolley.capacity}`}
            />

            {/* Temp timer */}
            {isCold && (
                <BarRow
                    label="Temp timer"
                    pct={tempPct}
                    color={tempPct > 80 ? '#ef4444' : '#06b6d4'}
                    right={`${fmt(s.tempTimer)} / 30:00`}
                />
            )}

            <div style={styles.divider} />

            <Row label="IPH"><span style={{ color: iphColor }}>{iph}</span></Row>
            <Row label="Time">{fmt(s.timeElapsed)}</Row>
            <Row label="Distance">{s.distanceWalked.toFixed(1)} m</Row>
            <Row label="Congestion lost">{fmt(s.congestionWaitTime)}</Row>
            <Row label="Exceptions">
                <span style={{ color: s.exceptionsHit > 0 ? '#ef4444' : '#6b7280' }}>
                    {s.exceptionsHit}
                </span>
            </Row>
            {s.trolley.returnTrips > 0 && (
                <Row label="Trolley trips">{s.trolley.returnTrips}</Row>
            )}

            {/* Route comparison */}
            {comparison && (
                <>
                    <div style={styles.divider} />
                    <div style={{ ...styles.label, marginBottom: '5px' }}>Route comparison</div>
                    <div style={styles.routeTable}>
                        <div style={styles.routeHeader}>
                            <span />
                            <span>Dist</span>
                            <span>IPH</span>
                        </div>
                        <div style={styles.routeRow}>
                            <span style={styles.label}>Naive</span>
                            <span style={styles.val}>{comparison.naive.totalDist}m</span>
                            <span style={styles.val}>{comparison.naive.iph}</span>
                        </div>
                        <div style={styles.routeRow}>
                            <span style={{ color: '#34d399' }}>Optimised</span>
                            <span style={{ color: '#34d399' }}>{comparison.optimised.totalDist}m</span>
                            <span style={{ color: '#34d399' }}>{comparison.optimised.iph}</span>
                        </div>
                        <div style={styles.routeRow}>
                            <span style={styles.label}>Saved</span>
                            <span style={{ color: '#a78bfa' }}>{comparison.savings.distMetres}m ({comparison.savings.distPercent}%)</span>
                            <span style={{ color: '#a78bfa' }}>+{comparison.savings.iphGain}</span>
                        </div>
                    </div>
                </>
            )}

            {/* Substitutions */}
            {s.completedItems?.some(i => i.wasOutOfStock) && (
                <>
                    <div style={styles.divider} />
                    <div style={{ ...styles.label, marginBottom: '4px' }}>
                        Substitutions ({s.completedItems.filter(i => i.wasOutOfStock).length})
                    </div>
                    {s.completedItems.filter(i => i.wasOutOfStock).map((item, idx) => (
                        <div key={idx} style={styles.eventRow}>
                            <span style={{ color: '#ef4444', marginRight: '4px' }}>✕</span>
                            <span style={{ color: '#6b7280', textDecoration: 'line-through', flex: 1 }}>
                                {item.product.name}
                            </span>
                            {item.substitutedWith && (
                                <span style={{ color: '#60a5fa', marginLeft: '4px' }}>
                                    → {item.substitutedWith.name}
                                </span>
                            )}
                        </div>
                    ))}
                </>
            )}

            {/* Exception history */}
            {s.completedItems?.some(i => i.exception) && (
                <>
                    <div style={styles.divider} />
                    <div style={{ ...styles.label, marginBottom: '4px' }}>
                        Exceptions ({s.completedItems.filter(i => i.exception).length})
                    </div>
                    {s.completedItems.filter(i => i.exception).map((item, idx) => (
                        <div key={idx} style={styles.eventRow}>
                            <span style={{ color: '#f59e0b', marginRight: '4px' }}>⚠</span>
                            <span style={{ color: '#9ca3af' }}>{item.product.name}</span>
                        </div>
                    ))}
                </>
            )}
        </div>
    )
}

const styles = {
    panel: {
        position: 'absolute',
        bottom: '16px',
        left: '16px',
        width: '230px',
        background: 'rgba(13, 17, 23, 0.93)',
        border: '1px solid #1f2937',
        borderRadius: '6px',
        padding: '12px 14px',
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#d1d5db',
        backdropFilter: 'blur(6px)',
        zIndex: 10,
        pointerEvents: 'auto',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '4px',
    },
    identity: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
    },
    close: {
        background: 'none',
        border: 'none',
        color: '#4b5563',
        cursor: 'pointer',
        fontSize: '13px',
        padding: '0',
        lineHeight: 1,
    },
    currentItem: {
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        marginBottom: '8px',
        fontSize: '10px',
    },
    divider: {
        borderTop: '1px solid #1f2937',
        margin: '7px 0',
    },
    statRow: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '3px',
    },
    barRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '4px',
    },
    label: { color: '#4b5563', flexShrink: 0 },
    val: { color: '#9ca3af' },
    barWrap: {
        flex: 1,
        height: '3px',
        background: '#1f2937',
        borderRadius: '2px',
        overflow: 'hidden',
    },
    bar: {
        height: '100%',
        borderRadius: '2px',
        transition: 'width 0.15s',
    },
    routeTable: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        fontSize: '10px',
    },
    routeHeader: {
        display: 'grid',
        gridTemplateColumns: '60px 1fr 1fr',
        color: '#374151',
        marginBottom: '1px',
    },
    routeRow: {
        display: 'grid',
        gridTemplateColumns: '60px 1fr 1fr',
    },
    eventRow: {
        display: 'flex',
        alignItems: 'flex-start',
        fontSize: '10px',
        marginBottom: '3px',
        lineHeight: 1.4,
        flexWrap: 'wrap',
        gap: '2px',
    },
}
