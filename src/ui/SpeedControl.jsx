import { useSimStore } from '../store/useSimStore.js'

// Slider uses a log2 scale: sliderVal = log2(speed), so speed = 2^sliderVal
// Range: 0.25x (–2) to 64x (6)
const SLIDER_MIN = -2
const SLIDER_MAX = 6
const PRESETS = [0.5, 1, 2, 4, 8, 16]

function toSlider(speed) {
    return Math.log2(Math.max(0.25, speed))
}

function fromSlider(val) {
    // Snap to nearest 0.25 step for cleanliness
    const raw = Math.pow(2, val)
    return Math.round(raw * 4) / 4
}

function fmtSpeed(s) {
    return s < 1 ? `${s}×` : Number.isInteger(s) ? `${s}×` : `${s.toFixed(2)}×`
}

export function SpeedControl() {
    const { speedMultiplier, setSpeed } = useSimStore()

    function onSlider(e) {
        setSpeed(fromSlider(parseFloat(e.target.value)))
    }

    return (
        <div style={styles.wrap}>
            <span style={styles.label}>{fmtSpeed(speedMultiplier)}</span>
            <input
                type="range"
                min={SLIDER_MIN}
                max={SLIDER_MAX}
                step={0.05}
                value={toSlider(speedMultiplier)}
                onChange={onSlider}
                style={styles.slider}
            />
            <div style={styles.presets}>
                {PRESETS.map(s => (
                    <button
                        key={s}
                        style={{ ...styles.btn, ...(speedMultiplier === s ? styles.active : {}) }}
                        onClick={() => setSpeed(s)}
                    >
                        {s}×
                    </button>
                ))}
            </div>
        </div>
    )
}

const styles = {
    wrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    label: {
        color: '#34d399',
        fontFamily: 'monospace',
        fontSize: '12px',
        minWidth: '38px',
        textAlign: 'right',
    },
    slider: {
        width: '90px',
        accentColor: '#10b981',
        cursor: 'pointer',
    },
    presets: {
        display: 'flex',
        gap: '3px',
    },
    btn: {
        padding: '3px 6px',
        background: 'transparent',
        border: '1px solid #374151',
        borderRadius: '4px',
        color: '#6b7280',
        fontSize: '11px',
        cursor: 'pointer',
        fontFamily: 'monospace',
        minWidth: '28px',
    },
    active: {
        borderColor: '#10b981',
        color: '#34d399',
        background: '#10b98122',
    },
}
