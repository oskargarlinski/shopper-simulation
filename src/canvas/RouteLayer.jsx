import { Layer, Line, Circle } from 'react-konva'
import { locationToPixel } from './AisleLayer.jsx'
import { computeVisualWaypoints } from './ShopperLayer.jsx'
import { SHOPPER_STATE } from '../constants/shopper.js'

const ZONE_COLOR = {
    AMBIENT: '#f59e0b',
    CHILLED: '#3b82f6',
    FROZEN:  '#06b6d4',
}

// Build a flat points array + dot positions from an ordered list of locations
function buildPath(locations, layout) {
    const segments = []
    const dots = []

    for (let i = 1; i < locations.length; i++) {
        const waypoints = computeVisualWaypoints(locations[i - 1], locations[i], layout)
        if (waypoints.length >= 2) {
            segments.push(waypoints.flatMap(p => [p.x, p.y]))
        }
        const px = locationToPixel(locations[i], layout)
        if (px) dots.push(px)
    }
    return { segments, dots }
}

export function RouteLayer({ shopperEntry, aisleLayout, showComparison }) {
    if (!shopperEntry || !aisleLayout) return null
    const { shopper, naiveRoute, optimisedRoute } = shopperEntry
    if (shopper.state === SHOPPER_STATE.COMPLETE || shopper.state === SHOPPER_STATE.IDLE) return null

    const color = ZONE_COLOR[shopper.shopType] || '#ffffff'

    if (showComparison && naiveRoute && optimisedRoute) {
        // ── Comparison mode: full planned routes from staging ──
        const start = shopper._stagingLocation || shopper.currentLocation

        const naiveLocations  = [start, ...naiveRoute.stops.map(s => s.location)]
        const optimLocations  = [start, ...optimisedRoute.stops.map(s => s.location)]

        const naive = buildPath(naiveLocations, aisleLayout)
        const optim = buildPath(optimLocations, aisleLayout)

        return (
            <Layer listening={false}>
                {/* Naive route - grey dashed */}
                {naive.segments.map((pts, i) => (
                    <Line key={`n${i}`} points={pts} stroke="#4b5563" strokeWidth={0.8}
                        opacity={0.5} dash={[2, 4]} listening={false} />
                ))}
                {naive.dots.map((d, i) => (
                    <Circle key={`nd${i}`} x={d.x} y={d.y} radius={1.5}
                        fill="#4b5563" opacity={0.4} listening={false} />
                ))}

                {/* Optimised route - zone colour */}
                {optim.segments.map((pts, i) => (
                    <Line key={`o${i}`} points={pts} stroke={color} strokeWidth={1}
                        opacity={0.6} dash={[3, 3]} listening={false} />
                ))}
                {optim.dots.map((d, i) => (
                    <Circle key={`od${i}`} x={d.x} y={d.y} radius={2}
                        stroke={color} strokeWidth={0.8} fill="transparent"
                        opacity={0.7} listening={false} />
                ))}
            </Layer>
        )
    }

    // ── Normal mode: remaining optimised path from current position ──
    const remaining = shopper.items.slice(shopper.currentItemIdx)
    if (remaining.length === 0) return null

    const locations = [shopper.currentLocation, ...remaining.map(i => i.product?.location).filter(Boolean)]
    const { segments, dots } = buildPath(locations, aisleLayout)
    // First dot = current target (highlight larger)
    const firstDot = dots[0]
    const restDots = dots.slice(1)

    return (
        <Layer listening={false}>
            {segments.map((pts, i) => (
                <Line key={i} points={pts} stroke={color} strokeWidth={0.8}
                    opacity={0.35} dash={[3, 4]} listening={false} />
            ))}
            {firstDot && (
                <Circle x={firstDot.x} y={firstDot.y} radius={3.5}
                    fill={color} opacity={1} listening={false} />
            )}
            {restDots.map((d, i) => (
                <Circle key={i} x={d.x} y={d.y} radius={2}
                    stroke={color} strokeWidth={0.8} fill="transparent"
                    opacity={0.4} listening={false} />
            ))}
        </Layer>
    )
}
