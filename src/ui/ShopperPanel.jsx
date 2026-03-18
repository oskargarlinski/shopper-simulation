import { SHOPPER_STATE } from '../constants/shopper.js'
import { useUIStore } from '../store/useUIStore.js'

const STATE_COLOUR = {
    [SHOPPER_STATE.IDLE]: '#4b5563',
    [SHOPPER_STATE.WALKING]: '#3b82f6',
    [SHOPPER_STATE.THINKING]: '#8b5cf6',
    [SHOPPER_STATE.PICKING]: '#10b981',
    [SHOPPER_STATE.SUBSTITUTING]: '#f59e0b',
    [SHOPPER_STATE.WAITING]: '#6366f1',
    [SHOPPER_STATE.RETURNING]: '#f97316',
    [SHOPPER_STATE.EXCEPTION]: '#ef4444',
    [SHOPPER_STATE.COMPLETE]: '#374151',
}

const ZONE_COLOUR = {
    AMBIENT: '#f59e0b',
    CHILLED: '#3b82f6',
    FROZEN: '#06b6d4',
}

export function ShopperPanel({ perShopper }) {
    const { selectedShopperId, setSelectedShopper } = useUIStore()

    if (!perShopper || perShopper.length === 0) {
        return <div style={styles.empty}>No shoppers</div>
    }

    return (
        <div style={styles.list}>
            {perShopper.map(s => (
                <ShopperCard
                    key={s.id}
                    shopper={s}
                    selected={selectedShopperId === s.id}
                    onClick={() => setSelectedShopper(s.id === selectedShopperId ? null : s.id)}
                />
            ))}
        </div>
    )
}

function ShopperCard({ shopper, selected, onClick }) {
    const stateColour = STATE_COLOUR[shopper.state] || '#6b7280'
    const zoneColour = ZONE_COLOUR[shopper.shopType] || '#6b7280'
    const progressPct = Math.min(100, shopper.progress)

    return (
        <div
            style={{
                ...styles.card,
                ...(selected ? styles.cardSelected : {}),
            }}
            onClick={onClick}
        >
            <div style={styles.cardHeader}>
                <span style={{ ...styles.zoneTag, background: zoneColour + '22', color: zoneColour }}>
                    {shopper.shopType[0]}
                </span>
                <span style={styles.shopperId}>#{shopper.id}</span>
                <span style={{ ...styles.stateTag, color: stateColour }}>
                    {shopper.state}
                </span>
                <span style={styles.iph}>{shopper.iph} iph</span>
            </div>

            <div style={styles.progressBar}>
                <div style={{ ...styles.progressFill, width: `${progressPct}%`, background: zoneColour }} />
            </div>

            <div style={styles.cardMeta}>
                <span>{shopper.itemsPicked}/{shopper.totalItems} items</span>
                <span>{shopper.distanceM}m</span>
            </div>

            {shopper.currentItem && (
                <div style={styles.currentItem}>
                    {shopper.currentItem}
                </div>
            )}

            {selected && (
                <div style={styles.detail}>
                    <div>Exceptions: {shopper.exceptionsHit}</div>
                    <div>Congestion delay: {shopper.congestionWaitTime}s</div>
                    {shopper.trolley && (
                        <div>Trolley: {shopper.trolley.itemCount}/{shopper.trolley.capacity} ({shopper.trolley.returnTrips} trips)</div>
                    )}
                </div>
            )}
        </div>
    )
}

const styles = {
    list: { padding: '8px' },
    empty: { padding: '12px', color: '#4b5563', fontFamily: 'monospace', fontSize: '12px' },
    card: {
        background: '#111827',
        border: '1px solid #1f2937',
        borderRadius: '6px',
        padding: '8px',
        marginBottom: '6px',
        cursor: 'pointer',
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#9ca3af',
    },
    cardSelected: {
        borderColor: '#374151',
        background: '#161f2e',
    },
    cardHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '5px',
    },
    zoneTag: {
        padding: '1px 5px',
        borderRadius: '3px',
        fontSize: '10px',
        fontWeight: 'bold',
    },
    shopperId: { color: '#4b5563' },
    stateTag: { flex: 1, fontSize: '10px' },
    iph: { color: '#34d399' },
    progressBar: {
        height: '2px',
        background: '#1f2937',
        borderRadius: '1px',
        marginBottom: '5px',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: '1px',
        transition: 'width 0.3s',
    },
    cardMeta: {
        display: 'flex',
        justifyContent: 'space-between',
        color: '#4b5563',
        fontSize: '10px',
    },
    currentItem: {
        marginTop: '4px',
        color: '#6b7280',
        fontSize: '10px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    detail: {
        marginTop: '6px',
        paddingTop: '6px',
        borderTop: '1px solid #1f2937',
        color: '#4b5563',
        fontSize: '10px',
        lineHeight: 1.6,
    },
}
