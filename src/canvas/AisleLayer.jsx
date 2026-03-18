import { Group, Layer, Rect, Text } from 'react-konva'

// ─── Geometry constants ───────────────────────────────────────────────────────
const SHELF_W = 8        // width of each shelf strip (px)
const CORRIDOR_W = 12    // shopper walking corridor width (px)
const AISLE_W = SHELF_W * 2 + CORRIDOR_W  // total aisle column width = 28px
const BAY_H = 9          // height per bay (px) - bays run vertically
const AISLE_GAP = 4      // horizontal gap between adjacent aisles
const FRONT_CORR = 28    // entrance corridor height at top
const BACK_CORR = 20     // back-wall corridor height at bottom
const MAIN_GAP = 32      // main cross-aisle between top and bottom banks
const PADDING = 20

// ─── Zone colours ─────────────────────────────────────────────────────────────
const ZONE_FILL = {
    AMBIENT: '#1c2230',
    CHILLED: '#162338',
    FROZEN: '#0a1e27',
}

const CORRIDOR_FILL = '#0d1117'
const CROSS_FILL = '#0b0e14'

function aisleShelfFill(aisle, side) {
    if (aisle.type === 'FROZEN') return ZONE_FILL.FROZEN
    if (aisle.type === 'CHILLED') return ZONE_FILL.CHILLED
    if (aisle.type === 'MIXED') {
        return side === 'L' ? ZONE_FILL.CHILLED : ZONE_FILL.AMBIENT
    }
    return ZONE_FILL.AMBIENT
}

// ─── Layout computation ───────────────────────────────────────────────────────
// Returns everything needed to draw the store and map locations to pixels.
// Layout: two horizontal banks of vertical aisle columns, connected by a
// main cross-aisle in the middle - just like a real top-down store view.
//
//   ENTRANCE
//   ─────────────────────────  (front corridor)
//   [A1][A2][A3]…[An/2]        (TOP BANK - bay 1 near entrance, bay N near cross-aisle)
//   ─────────────────────────  (main cross-aisle)
//   [An/2+1]…[An]              (BOTTOM BANK - bay 1 near cross-aisle, bay N near back wall)
//   ─────────────────────────  (back wall)

// Zone sort order: FROZEN leftmost, then CHILLED, MIXED, STANDARD (ambient)
const ZONE_ORDER = { FROZEN: 0, CHILLED: 1, MIXED: 2, STANDARD: 3 }

export function computeAisleLayout(store) {
    if (!store || store.aisles.length === 0) {
        return { aisles: [], width: 400, height: 300, topBankCount: 0, meta: {} }
    }

    // Sort by zone so same-type aisles form visual columns across both banks
    const allAisles = [...store.aisles].sort(
        (a, b) => (ZONE_ORDER[a.type] ?? 3) - (ZONE_ORDER[b.type] ?? 3)
    )
    const topBankCount = Math.ceil(allAisles.length / 2)
    const topBank = allAisles.slice(0, topBankCount)
    const bottomBank = allAisles.slice(topBankCount)

    const maxTopBays = Math.max(...topBank.map(a => a.numBays), 1)
    const maxBotBays = bottomBank.length > 0 ? Math.max(...bottomBank.map(a => a.numBays), 1) : 0
    const numCols = Math.max(topBank.length, bottomBank.length)

    // Vertical positions
    const frontCorrTop = PADDING
    const topBankTop = frontCorrTop + FRONT_CORR           // where top aisles start (bay 1 = top)
    const topBankBottom = topBankTop + maxTopBays * BAY_H  // where top aisles end
    const mainCorrTop = topBankBottom
    const mainCorrBottom = mainCorrTop + MAIN_GAP
    const botBankTop = mainCorrBottom                       // where bottom aisles start (bay 1 = top)
    const botBankBottom = botBankTop + maxBotBays * BAY_H
    const backCorrBottom = botBankBottom + BACK_CORR

    const storeW = PADDING * 2 + numCols * (AISLE_W + AISLE_GAP) - AISLE_GAP
    const storeH = backCorrBottom + PADDING

    const aislesLayout = []

    topBank.forEach((aisle, i) => {
        const x = PADDING + i * (AISLE_W + AISLE_GAP)
        const aisleH = aisle.numBays * BAY_H
        aislesLayout.push({
            aisle,
            bank: 'top',
            colIdx: i,
            x,
            aisleTop: topBankTop,           // y of bay 1 (top)
            aisleBottom: topBankTop + aisleH,
            aisleH,
            shelfLX: x,
            corridorX: x + SHELF_W,
            shelfRX: x + SHELF_W + CORRIDOR_W,
        })
    })

    bottomBank.forEach((aisle, i) => {
        const x = PADDING + i * (AISLE_W + AISLE_GAP)
        const aisleH = aisle.numBays * BAY_H
        aislesLayout.push({
            aisle,
            bank: 'bottom',
            colIdx: i,
            x,
            aisleTop: botBankTop,
            aisleBottom: botBankTop + aisleH,
            aisleH,
            shelfLX: x,
            corridorX: x + SHELF_W,
            shelfRX: x + SHELF_W + CORRIDOR_W,
        })
    })

    return {
        aisles: aislesLayout,
        width: storeW,
        height: storeH,
        topBankCount,
        meta: { frontCorrTop, topBankTop, topBankBottom, mainCorrTop, mainCorrBottom, botBankTop, botBankBottom, backCorrBottom, storeW },
    }
}

// Maps a shopper's { aisle, bay, side } location to canvas pixel coords
export function locationToPixel(location, layout) {
    const found = layout.aisles.find(a => a.aisle.number === location.aisle)
    if (!found) return null

    const bay = location.bay || 1
    const x = found.corridorX + CORRIDOR_W / 2          // centre of walking corridor
    const y = found.aisleTop + (bay - 0.5) * BAY_H      // centre of the bay row

    return { x, y }
}

// ─── React-Konva component ────────────────────────────────────────────────────
export function AisleLayer({ store }) {
    const layout = computeAisleLayout(store)
    const { aisles, width, height, meta } = layout

    if (!store) return null

    const { frontCorrTop, topBankTop, mainCorrTop, mainCorrBottom, botBankBottom, backCorrBottom, storeW } = meta

    return (
        <Layer listening={false}>
            {/* Canvas background */}
            <Rect x={0} y={0} width={width} height={height} fill="#080a0d" />

            {/* Front entrance corridor */}
            <Rect x={0} y={frontCorrTop} width={storeW} height={topBankTop - frontCorrTop} fill={CROSS_FILL} />

            {/* Main cross-aisle */}
            <Rect x={0} y={mainCorrTop} width={storeW} height={mainCorrBottom - mainCorrTop} fill={CROSS_FILL} />

            {/* Back wall corridor */}
            <Rect x={0} y={botBankBottom} width={storeW} height={backCorrBottom - botBankBottom} fill={CROSS_FILL} />

            {/* Entrance label */}
            <Text x={PADDING} y={frontCorrTop + 4} text="ENTRANCE" fontSize={7} fill="#2d3748" letterSpacing={2} />

            {/* Each aisle column */}
            {aisles.map(({ aisle, x, aisleTop, aisleH }) => (
                <Group key={aisle.number}>
                    {/* Left shelf */}
                    <Rect
                        x={x}
                        y={aisleTop}
                        width={SHELF_W}
                        height={aisleH}
                        fill={aisleShelfFill(aisle, 'L')}
                    />
                    {/* Walking corridor */}
                    <Rect
                        x={x + SHELF_W}
                        y={aisleTop}
                        width={CORRIDOR_W}
                        height={aisleH}
                        fill={CORRIDOR_FILL}
                    />
                    {/* Right shelf */}
                    <Rect
                        x={x + SHELF_W + CORRIDOR_W}
                        y={aisleTop}
                        width={SHELF_W}
                        height={aisleH}
                        fill={aisleShelfFill(aisle, 'R')}
                    />
                    {/* Aisle label */}
                    <Text
                        x={x}
                        y={aisleTop + aisleH + 3}
                        width={AISLE_W}
                        text={aisle.internalCode}
                        fontSize={7}
                        fill="#2d3748"
                        align="center"
                    />
                </Group>
            ))}
        </Layer>
    )
}

export { PADDING, SHELF_W, CORRIDOR_W, AISLE_W, BAY_H, AISLE_GAP }
