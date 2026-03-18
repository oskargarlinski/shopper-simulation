import { useRef, useState, useCallback, useMemo } from 'react'
import { Stage } from 'react-konva'
import { AisleLayer, computeAisleLayout } from './AisleLayer.jsx'
import { ShopperLayer } from './ShopperLayer.jsx'
import { HeatmapLayer } from './HeatmapLayer.jsx'
import { RouteLayer } from './RouteLayer.jsx'

export function StoreCanvas({
    store, shoppers, heatmap, showHeatmap,
    onSelectShopper, selectedShopperId, selectedShopperEntry,
    showLabels, showRouteComparison,
    width, height,
}) {
    const stageRef = useRef(null)
    const [scale, setScale] = useState(1)

    const aisleLayout = useMemo(() => computeAisleLayout(store), [store])

    const handleWheel = useCallback((e) => {
        e.evt.preventDefault()
        const stage = stageRef.current
        if (!stage) return

        const oldScale = stage.scaleX()
        const pointer = stage.getPointerPosition()
        const scaleBy = 1.08
        const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy
        const clamped = Math.min(Math.max(newScale, 0.3), 8)

        const mousePointTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
        }

        stage.scale({ x: clamped, y: clamped })
        stage.position({
            x: pointer.x - mousePointTo.x * clamped,
            y: pointer.y - mousePointTo.y * clamped,
        })
        setScale(clamped)
    }, [])

    if (!store) {
        return (
            <div style={{
                width, height,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: '#080a0d', color: '#4a5568', fontFamily: 'monospace',
            }}>
                No store loaded
            </div>
        )
    }

    return (
        <Stage
            ref={stageRef}
            width={width}
            height={height}
            draggable
            onWheel={handleWheel}
            style={{ background: '#080a0d', cursor: 'grab' }}
        >
            <AisleLayer store={store} />
            <HeatmapLayer heatmap={heatmap} aisleLayout={aisleLayout} visible={showHeatmap} />
            <RouteLayer
                shopperEntry={selectedShopperEntry}
                aisleLayout={aisleLayout}
                showComparison={showRouteComparison}
            />
            <ShopperLayer
                shoppers={shoppers}
                aisleLayout={aisleLayout}
                onSelectShopper={onSelectShopper}
                selectedShopperId={selectedShopperId}
                showLabels={showLabels}
            />
        </Stage>
    )
}
