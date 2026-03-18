export function MetricsExport({ perShopper }) {
    function handleExport() {
        if (!perShopper?.length) return

        const header = 'id,shopType,state,itemsPicked,totalItems,iph,distanceM,exceptionsHit,congestionWaitSec,trolleyReturnTrips\n'
        const rows = perShopper.map(s =>
            [
                s.id, s.shopType, s.state, s.itemsPicked, s.totalItems,
                s.iph, s.distanceM, s.exceptionsHit, s.congestionWaitTime,
                s.trolley?.returnTrips ?? 0,
            ].join(',')
        ).join('\n')

        const blob = new Blob([header + rows], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `shoppers-${Date.now()}.csv`
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <button style={styles.btn} onClick={handleExport} disabled={!perShopper?.length}>
            Export CSV
        </button>
    )
}

const styles = {
    btn: {
        padding: '4px 10px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '4px',
        color: '#6b7280',
        fontSize: '11px',
        cursor: 'pointer',
    },
}
