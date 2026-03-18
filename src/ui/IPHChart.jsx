import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, ReferenceLine, Tooltip } from 'recharts'
import { SIM } from '../constants/sim.js'

export function IPHChart({ iphHistory }) {
    if (!iphHistory || iphHistory.length < 2) {
        return (
            <div style={styles.empty}>
                IPH chart will appear once simulation starts
            </div>
        )
    }

    const data = iphHistory.map(p => ({
        tick: p.tick,
        iph: p.teamIPH,
    }))

    return (
        <div style={styles.wrap}>
            <div style={styles.title}>Team IPH over Time</div>
            <ResponsiveContainer width="100%" height={120}>
                <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <XAxis
                        dataKey="tick"
                        tick={{ fill: '#4b5563', fontSize: 9 }}
                        axisLine={{ stroke: '#1f2937' }}
                        tickLine={false}
                    />
                    <YAxis
                        tick={{ fill: '#4b5563', fontSize: 9 }}
                        axisLine={{ stroke: '#1f2937' }}
                        tickLine={false}
                    />
                    <Tooltip
                        contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 4 }}
                        labelStyle={{ color: '#6b7280', fontSize: 10 }}
                        itemStyle={{ color: '#34d399', fontSize: 10 }}
                        formatter={(v) => [`${v} iph`, 'Team IPH']}
                    />
                    <ReferenceLine
                        y={SIM.TARGET_ITEMS_HOUR}
                        stroke="#f59e0b"
                        strokeDasharray="4 2"
                        label={{ value: `${SIM.TARGET_ITEMS_HOUR} target`, fill: '#92400e', fontSize: 8 }}
                    />
                    <Line
                        type="monotone"
                        dataKey="iph"
                        stroke="#34d399"
                        strokeWidth={1.5}
                        dot={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}

const styles = {
    wrap: { padding: '8px 12px' },
    title: {
        color: '#6b7280',
        fontSize: '10px',
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
        marginBottom: '6px',
        fontFamily: 'monospace',
    },
    empty: {
        padding: '12px',
        color: '#374151',
        fontSize: '11px',
        fontFamily: 'monospace',
        textAlign: 'center',
    },
}
