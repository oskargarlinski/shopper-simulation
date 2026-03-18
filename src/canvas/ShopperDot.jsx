import { useRef, useEffect } from 'react'
import { Group, Circle, Text } from 'react-konva'
import Konva from 'konva'
import { SHOPPER_STATE } from '../constants/shopper.js'

const ZONE_COLOUR = {
    AMBIENT: '#f59e0b',
    CHILLED: '#3b82f6',
    FROZEN: '#06b6d4',
}

const STATE_OPACITY = {
    [SHOPPER_STATE.IDLE]:        0.4,
    [SHOPPER_STATE.WALKING]:     1,
    [SHOPPER_STATE.THINKING]:    1,
    [SHOPPER_STATE.PICKING]:     1,
    [SHOPPER_STATE.SUBSTITUTING]:1,
    [SHOPPER_STATE.WAITING]:     0.7,
    [SHOPPER_STATE.RETURNING]:   0.8,
    [SHOPPER_STATE.EXCEPTION]:   1,
    [SHOPPER_STATE.COMPLETE]:    0.3,
}

const PULSE_STATES = new Set([
    SHOPPER_STATE.PICKING,
    SHOPPER_STATE.SUBSTITUTING,
    SHOPPER_STATE.THINKING,
    SHOPPER_STATE.EXCEPTION,
])

export function ShopperDot({ shopper, x, y, onSelect, isSelected, showLabel }) {
    const pulseRef = useRef(null)
    const tweenRef = useRef(null)

    const colour = ZONE_COLOUR[shopper.shopType] || '#ffffff'
    const opacity = STATE_OPACITY[shopper.state] ?? 1
    const isPulsing = PULSE_STATES.has(shopper.state)
    const isException = shopper.state === SHOPPER_STATE.EXCEPTION
    const dotColour = isException ? '#ef4444' : colour
    const radius = shopper.state === SHOPPER_STATE.COMPLETE ? 2.5 : 4

    useEffect(() => {
        if (!pulseRef.current) return

        if (isPulsing) {
            if (tweenRef.current) tweenRef.current.destroy()
            pulseRef.current.radius(4)
            pulseRef.current.opacity(0.6)

            tweenRef.current = new Konva.Tween({
                node: pulseRef.current,
                radius: 14,
                opacity: 0,
                duration: 1,
                easing: Konva.Easings.EaseOut,
                onFinish() {
                    if (pulseRef.current) {
                        pulseRef.current.radius(4)
                        pulseRef.current.opacity(0.6)
                        tweenRef.current?.reset()
                        tweenRef.current?.play()
                    }
                },
            })
            tweenRef.current.play()
        } else {
            if (tweenRef.current) {
                tweenRef.current.destroy()
                tweenRef.current = null
            }
            if (pulseRef.current) {
                pulseRef.current.radius(0)
                pulseRef.current.opacity(0)
            }
        }

        return () => {
            if (tweenRef.current) {
                tweenRef.current.destroy()
                tweenRef.current = null
            }
        }
    }, [isPulsing])

    return (
        <Group
            x={x}
            y={y}
            opacity={opacity}
            onClick={() => onSelect?.(shopper.id)}
            onTap={() => onSelect?.(shopper.id)}
            style={{ cursor: 'pointer' }}
        >
            {/* Selection ring */}
            {isSelected && (
                <Circle
                    radius={radius + 4}
                    stroke={dotColour}
                    strokeWidth={1.5}
                    fill="transparent"
                    opacity={0.8}
                    listening={false}
                />
            )}
            {/* Pulse ring */}
            <Circle
                ref={pulseRef}
                radius={0}
                fill={dotColour}
                opacity={0}
                listening={false}
            />
            {/* Main dot */}
            <Circle
                radius={radius}
                fill={dotColour}
                strokeWidth={0}
            />
            {/* ID label */}
            {showLabel && (
                <Text
                    x={radius + 2}
                    y={-4}
                    text={`#${shopper.id}`}
                    fontSize={7}
                    fill={dotColour}
                    opacity={0.85}
                    listening={false}
                />
            )}
        </Group>
    )
}
