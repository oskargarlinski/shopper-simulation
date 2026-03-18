import { Layer, Rect } from 'react-konva'
import { BAY_H, SHELF_W, CORRIDOR_W } from './AisleLayer.jsx'
import { SIM } from '../constants/sim.js'

export function HeatmapLayer({ heatmap, aisleLayout, visible }) {
    if (!visible || !heatmap || heatmap.size === 0) return null

    const maxDist = Math.max(...Array.from(heatmap.values()).map(v => v.totalDistance), 1)

    return (
        <Layer listening={false}>
            {Array.from(heatmap.entries()).map(([key, entry]) => {
                const found = aisleLayout.aisles.find(a => a.aisle.number === entry.aisleNumber)
                if (!found) return null

                const opacity = Math.min(0.7, (entry.totalDistance / maxDist) * 0.7)
                const sectionH = SIM.CONGESTION_SECTION_SIZE * BAY_H
                const sectionY = found.aisleTop + entry.section * sectionH

                return (
                    <Rect
                        key={key}
                        x={found.corridorX}
                        y={sectionY}
                        width={CORRIDOR_W}
                        height={Math.min(sectionH, found.aisleH - entry.section * sectionH)}
                        fill="#ff4500"
                        opacity={opacity}
                        listening={false}
                    />
                )
            })}
        </Layer>
    )
}
