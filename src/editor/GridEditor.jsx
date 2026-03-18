import { useRef, useCallback } from 'react'
import { Stage, Layer, Group, Rect, Text } from 'react-konva'
import { useEditorStore } from '../store/useEditorStore.js'
import { ZONE } from '../constants/store.js'

const CELL_W = 18
const CELL_H = 22
const ROW_LABEL_W = 32
const PADDING = 12

const ZONE_FILL = {
    [ZONE.AMBIENT]: '#1c2230',
    [ZONE.CHILLED]: '#162338',
    [ZONE.FROZEN]:  '#0a1e27',
}

const ZONE_BORDER = {
    [ZONE.AMBIENT]: '#f59e0b',
    [ZONE.CHILLED]: '#3b82f6',
    [ZONE.FROZEN]:  '#06b6d4',
}

function getCellFill(layout, row, col) {
    if (!layout.cells[row]?.[col]) return '#0d1117'
    // Use left zone for left half, right zone for right half of cell
    const zone = layout.zones[row]
    return ZONE_FILL[zone?.leftZone] || ZONE_FILL.AMBIENT
}

function getCellStroke(layout, row, col) {
    if (!layout.cells[row]?.[col]) return '#1a1f2e'
    const zone = layout.zones[row]
    return ZONE_BORDER[zone?.leftZone] || ZONE_BORDER.AMBIENT
}

export function GridEditor({ width, height, selectedRow, onSelectRow }) {
    const { layout, setCell, paintRow, setIsDragging, isDragging } = useEditorStore()
    const dragStartCol = useRef(null)
    const dragRow = useRef(null)

    const stageW = PADDING * 2 + ROW_LABEL_W + layout.cols * CELL_W
    const stageH = PADDING * 2 + layout.rows * CELL_H

    const getCellFromPos = useCallback((stage) => {
        const pos = stage.getPointerPosition()
        if (!pos) return null
        const col = Math.floor((pos.x - PADDING - ROW_LABEL_W) / CELL_W)
        const row = Math.floor((pos.y - PADDING) / CELL_H)
        if (row < 0 || row >= layout.rows || col < 0 || col >= layout.cols) return null
        return { row, col }
    }, [layout.rows, layout.cols])

    const getRowFromPos = useCallback((stage) => {
        const pos = stage.getPointerPosition()
        if (!pos) return null
        if (pos.x < PADDING || pos.x >= PADDING + ROW_LABEL_W) return null
        const row = Math.floor((pos.y - PADDING) / CELL_H)
        if (row < 0 || row >= layout.rows) return null
        return row
    }, [layout.rows])

    const handleMouseDown = useCallback((e) => {
        const stage = e.target.getStage()

        // Row label area → select row
        const labelRow = getRowFromPos(stage)
        if (labelRow != null) {
            onSelectRow?.(labelRow === selectedRow ? null : labelRow)
            return
        }

        // Cell area → paint
        const cell = getCellFromPos(stage)
        if (!cell) return
        dragRow.current = cell.row
        dragStartCol.current = cell.col
        setIsDragging(true)
        setCell(cell.row, cell.col, !layout.cells[cell.row]?.[cell.col])
    }, [getCellFromPos, getRowFromPos, layout, setCell, setIsDragging, onSelectRow, selectedRow])

    const handleMouseMove = useCallback((e) => {
        if (!isDragging || dragRow.current === null) return
        const cell = getCellFromPos(e.target.getStage())
        if (!cell || cell.row !== dragRow.current) return
        const colStart = Math.min(dragStartCol.current, cell.col)
        const colEnd   = Math.max(dragStartCol.current, cell.col)
        paintRow(cell.row, colStart, colEnd)
    }, [isDragging, getCellFromPos, paintRow])

    const handleMouseUp = useCallback(() => {
        dragRow.current = null
        dragStartCol.current = null
        setIsDragging(false)
    }, [setIsDragging])

    return (
        <Stage
            width={Math.min(width, stageW)}
            height={Math.min(height, stageH)}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ background: '#0d1117', cursor: 'crosshair' }}
        >
            <Layer>
                {Array.from({ length: layout.rows }, (_, row) => {
                    const hasActive = layout.cells[row]?.some(Boolean)
                    const zoneConf = layout.zones[row] || {}
                    const isSelected = row === selectedRow

                    return (
                        <Group key={row}>
                            {/* Selected row highlight */}
                            {isSelected && (
                                <Rect
                                    x={PADDING}
                                    y={PADDING + row * CELL_H}
                                    width={stageW - PADDING * 2}
                                    height={CELL_H}
                                    fill="#ffffff0a"
                                    listening={false}
                                />
                            )}

                            {/* Row number label */}
                            <Text
                                x={PADDING}
                                y={PADDING + row * CELL_H + CELL_H / 2 - 5}
                                text={String(row + 1).padStart(2, '0')}
                                fontSize={9}
                                fill={isSelected ? '#9ca3af' : '#4a5568'}
                                width={ROW_LABEL_W - 8}
                                align="right"
                            />

                            {/* Left zone indicator */}
                            <Rect
                                x={PADDING + ROW_LABEL_W - 6}
                                y={PADDING + row * CELL_H + 2}
                                width={2}
                                height={CELL_H - 4}
                                fill={ZONE_BORDER[zoneConf.leftZone] || ZONE_BORDER.AMBIENT}
                                opacity={hasActive ? 0.9 : 0.2}
                            />
                            {/* Right zone indicator */}
                            <Rect
                                x={PADDING + ROW_LABEL_W - 3}
                                y={PADDING + row * CELL_H + 2}
                                width={2}
                                height={CELL_H - 4}
                                fill={ZONE_BORDER[zoneConf.rightZone] || ZONE_BORDER.AMBIENT}
                                opacity={hasActive ? 0.9 : 0.2}
                            />

                            {/* Bay cells */}
                            {Array.from({ length: layout.cols }, (_, col) => {
                                const active = layout.cells[row]?.[col]
                                return (
                                    <Rect
                                        key={col}
                                        x={PADDING + ROW_LABEL_W + col * CELL_W + 1}
                                        y={PADDING + row * CELL_H + 2}
                                        width={CELL_W - 2}
                                        height={CELL_H - 4}
                                        fill={getCellFill(layout, row, col)}
                                        stroke={getCellStroke(layout, row, col)}
                                        strokeWidth={active ? 1 : 0.5}
                                        opacity={active ? 1 : 0.35}
                                    />
                                )
                            })}
                        </Group>
                    )
                })}
            </Layer>
        </Stage>
    )
}
