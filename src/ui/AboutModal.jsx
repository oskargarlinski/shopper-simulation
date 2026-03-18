export function AboutModal({ onClose }) {
    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.modal} onClick={e => e.stopPropagation()}>
                <div style={styles.header}>
                    <span style={styles.title}>Shopper Simulation</span>
                    <button style={styles.close} onClick={onClose}>✕</button>
                </div>

                <p style={styles.lead}>
                    A tick-based simulation of an online grocery fulfilment operation -
                    modelling pickers navigating a real store layout to fulfil daily pick targets.
                </p>

                <div style={styles.sections}>
                    <Section title="What it models">
                        <Item label="Daily pick target">
                            A team of pickers works through a configurable daily item target
                            (e.g. 15,000 items). Each picker is dynamically assigned a zone
                            (ambient, chilled, frozen) and a randomised pick list on every run,
                            reflecting how lane drops and driver routes vary throughout the day.
                        </Item>
                        <Item label="Route optimisation">
                            Two routes are computed per run: a <em>naive</em> route (aisles in
                            numerical order) and an <em>optimised</em> route using a
                            nearest-neighbour heuristic - a practical TSP approximation that
                            picks the closest unvisited aisle at each step. The savings in
                            distance and IPH are tracked across the full day.
                        </Item>
                        <Item label="Congestion">
                            Each tick, a congestion map groups shoppers into aisle sections
                            (every 3 bays). When ≥2 pickers share a section, walking speed
                            drops to 50%; at ≥3, it drops to 25%. Accumulated wait time is
                            reported per picker.
                        </Item>
                        <Item label="Cold chain">
                            Chilled and frozen pickers have a 30-minute timer. If they spend
                            too long on the floor without returning to staging, they are forced
                            back - reflecting real cold-chain compliance requirements.
                        </Item>
                        <Item label="Trolley capacity">
                            Each picker has a configurable trolley capacity. When full, they
                            return to their zone staging area to dispatch and restart - adding
                            realistic return trips to the distance and time totals.
                        </Item>
                        <Item label="Exceptions &amp; substitutions">
                            A 5% chance of an exception per pick (damaged item, missing stock)
                            adds a 30-second penalty. Out-of-stock items trigger substitution
                            logic. Both are tracked and surfaced per picker.
                        </Item>
                    </Section>

                    <Section title="Key metrics">
                        <Item label="IPH (Items Per Hour)">
                            The primary warehouse fulfilment KPI. Computed as
                            items picked ÷ hours elapsed, averaged across active pickers.
                        </Item>
                        <Item label="Avg distance saved">
                            Mean metres saved per picker run by taking the optimised route
                            over the naive route, averaged across all runs in the day.
                        </Item>
                    </Section>

                    <Section title="Tech">
                        <p style={styles.tech}>
                            React 18 · react-konva (canvas) · Zustand · Recharts · Vite
                        </p>
                        <p style={styles.tech}>
                            Pure functional tick loop - each tick returns a new immutable
                            simulation state, making the system deterministic and easy to replay.
                            The store editor produces a <code style={styles.code}>GridLayout</code> that
                            is compiled into the same aisle/bay/side model the simulation consumes,
                            so any store configuration can be simulated without code changes.
                        </p>
                    </Section>
                </div>
            </div>
        </div>
    )
}

function Section({ title, children }) {
    return (
        <div style={sectionStyles.wrap}>
            <div style={sectionStyles.title}>{title}</div>
            {children}
        </div>
    )
}

function Item({ label, children }) {
    return (
        <div style={itemStyles.wrap}>
            <span style={itemStyles.label}>{label}</span>
            <span style={itemStyles.body}>{children}</span>
        </div>
    )
}

const styles = {
    overlay: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
    },
    modal: {
        background: '#0d1117',
        border: '1px solid #1f2937',
        borderRadius: '8px',
        padding: '28px 32px',
        width: '560px',
        maxHeight: '80vh',
        overflowY: 'auto',
        fontFamily: 'monospace',
        color: '#d1d5db',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
    },
    title: {
        color: '#34d399',
        fontSize: '16px',
        fontWeight: 'bold',
        letterSpacing: '0.05em',
    },
    close: {
        background: 'none',
        border: 'none',
        color: '#4b5563',
        fontSize: '14px',
        cursor: 'pointer',
        fontFamily: 'monospace',
    },
    lead: {
        color: '#9ca3af',
        fontSize: '12px',
        lineHeight: 1.7,
        marginBottom: '20px',
        borderBottom: '1px solid #1f2937',
        paddingBottom: '16px',
    },
    sections: { display: 'flex', flexDirection: 'column', gap: '20px' },
    tech: { color: '#6b7280', fontSize: '11px', lineHeight: 1.7, margin: '0 0 6px 0' },
    code: { color: '#34d399', background: '#111827', padding: '1px 4px', borderRadius: '3px' },
}

const sectionStyles = {
    wrap: {},
    title: {
        color: '#6b7280',
        fontSize: '10px',
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
        marginBottom: '10px',
        borderBottom: '1px solid #1f2937',
        paddingBottom: '4px',
    },
}

const itemStyles = {
    wrap: {
        display: 'grid',
        gridTemplateColumns: '140px 1fr',
        gap: '8px',
        marginBottom: '8px',
        fontSize: '11px',
        lineHeight: 1.6,
    },
    label: { color: '#34d399', alignSelf: 'start', paddingTop: '1px' },
    body: { color: '#9ca3af' },
}
