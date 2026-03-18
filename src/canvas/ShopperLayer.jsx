import { useState, useRef, useEffect } from 'react'
import { Layer, Circle } from 'react-konva'
import Konva from 'konva'
import { ShopperDot } from './ShopperDot.jsx'
import { locationToPixel } from './AisleLayer.jsx'
import { SHOPPER_STATE } from '../constants/shopper.js'

// ─── Visual waypoint routing ──────────────────────────────────────────────────

function getAisleEntry(aisleNumber, layout) {
    return layout.aisles.find(a => a.aisle.number === aisleNumber) || null
}

function aisleEntryY(entry, end, meta) {
    if (entry.bank === 'top') {
        return end === 'front' ? meta.topBankTop : meta.mainCorrTop
    }
    return end === 'front' ? meta.mainCorrBottom : meta.botBankBottom
}

function chooseBestEnd(srcEntry, dstEntry, srcY, dstY, meta) {
    if (srcEntry.bank !== dstEntry.bank) {
        return {
            srcEnd: srcEntry.bank === 'top' ? 'back' : 'front',
            dstEnd: dstEntry.bank === 'top' ? 'back' : 'front',
        }
    }
    const topY = srcEntry.bank === 'top' ? meta.topBankTop : meta.mainCorrBottom
    const botY = srcEntry.bank === 'top' ? meta.mainCorrTop : meta.botBankBottom
    const dFront = Math.abs(srcY - topY) + Math.abs(dstY - topY)
    const dBack  = Math.abs(srcY - botY)  + Math.abs(dstY - botY)
    return dFront <= dBack
        ? { srcEnd: 'front', dstEnd: 'front' }
        : { srcEnd: 'back',  dstEnd: 'back'  }
}

export function computeVisualWaypoints(fromLoc, toLoc, layout) {
    const { meta } = layout
    const src = locationToPixel(fromLoc, layout)
    const dst = locationToPixel(toLoc, layout)
    if (!src || !dst) return (src && dst) ? [src, dst] : []

    const srcEntry = getAisleEntry(fromLoc.aisle, layout)
    const dstEntry = getAisleEntry(toLoc.aisle, layout)

    if (fromLoc.aisle === toLoc.aisle) return [src, dst]
    if (!srcEntry || !dstEntry || !meta) return [src, dst]

    const { srcEnd, dstEnd } = chooseBestEnd(srcEntry, dstEntry, src.y, dst.y, meta)

    const srcExitY = aisleEntryY(srcEntry, srcEnd, meta)
    const dstExitY = aisleEntryY(dstEntry, dstEnd, meta)
    const srcX = src.x
    const dstX = dst.x

    const waypoints = [src]

    const p1 = { x: srcX, y: srcExitY }
    if (Math.abs(p1.y - src.y) > 0.5) waypoints.push(p1)

    const p2 = { x: dstX, y: srcExitY }
    if (Math.abs(p2.x - (waypoints[waypoints.length - 1]?.x ?? srcX)) > 0.5) waypoints.push(p2)

    if (Math.abs(dstExitY - srcExitY) > 0.5) {
        waypoints.push({ x: dstX, y: dstExitY })
    }

    waypoints.push(dst)
    return waypoints
}

function pathLength(waypoints) {
    let len = 0
    for (let i = 1; i < waypoints.length; i++) {
        const dx = waypoints[i].x - waypoints[i - 1].x
        const dy = waypoints[i].y - waypoints[i - 1].y
        len += Math.sqrt(dx * dx + dy * dy)
    }
    return len
}

export function interpolateWaypoints(waypoints, f) {
    if (waypoints.length === 0) return null
    if (waypoints.length === 1) return waypoints[0]
    if (f <= 0) return waypoints[0]
    if (f >= 1) return waypoints[waypoints.length - 1]

    const total = pathLength(waypoints)
    const target = total * f
    let accumulated = 0

    for (let i = 1; i < waypoints.length; i++) {
        const dx = waypoints[i].x - waypoints[i - 1].x
        const dy = waypoints[i].y - waypoints[i - 1].y
        const segLen = Math.sqrt(dx * dx + dy * dy)
        if (accumulated + segLen >= target) {
            const t = segLen > 0 ? (target - accumulated) / segLen : 0
            return {
                x: waypoints[i - 1].x + dx * t,
                y: waypoints[i - 1].y + dy * t,
            }
        }
        accumulated += segLen
    }
    return waypoints[waypoints.length - 1]
}

// ─── Shopper position ─────────────────────────────────────────────────────────

function getShopperPos(shopper, layout) {
    const isWalking   = shopper.state === SHOPPER_STATE.WALKING
    const isReturning = shopper.state === SHOPPER_STATE.RETURNING

    if ((isWalking || isReturning) && shopper._walkFrom != null && shopper._walkFraction != null) {
        const targetLoc = isReturning
            ? shopper._stagingLocation
            : shopper.currentItem?.product?.location

        if (targetLoc && shopper._walkFrom) {
            const waypoints = computeVisualWaypoints(shopper._walkFrom, targetLoc, layout)
            if (waypoints.length >= 2) {
                const pos = interpolateWaypoints(waypoints, shopper._walkFraction)
                if (pos) return pos
            }
        }

        const src = locationToPixel(shopper._walkFrom, layout)
        const dst = targetLoc ? locationToPixel(targetLoc, layout) : null
        if (src && dst) {
            const f = shopper._walkFraction
            return { x: src.x + (dst.x - src.x) * f, y: src.y + (dst.y - src.y) * f }
        }
        if (src) return src
    }

    return locationToPixel(shopper.currentLocation, layout)
}

// ─── Pickup particle ──────────────────────────────────────────────────────────

const ZONE_COLOR = {
    AMBIENT: '#f59e0b',
    CHILLED: '#3b82f6',
    FROZEN:  '#06b6d4',
}

let _pid = 0

function PickupParticle({ x, y, color, onDone }) {
    const ref = useRef(null)

    useEffect(() => {
        if (!ref.current) return
        const tween = new Konva.Tween({
            node: ref.current,
            radius: 9,
            opacity: 0,
            duration: 0.65,
            easing: Konva.Easings.EaseOut,
            onFinish: onDone,
        })
        tween.play()
        return () => tween.destroy()
    }, [])

    return (
        <Circle
            ref={ref}
            x={x}
            y={y}
            radius={2.5}
            fill={color}
            opacity={0.85}
            listening={false}
        />
    )
}

// ─── Layer ────────────────────────────────────────────────────────────────────

export function ShopperLayer({ shoppers, aisleLayout, onSelectShopper, selectedShopperId, showLabels }) {
    const prevStatesRef = useRef({})
    const [particles, setParticles] = useState([])

    // Detect PICKING transitions → spawn burst particle
    useEffect(() => {
        const newP = []
        for (const entry of shoppers) {
            const s = entry.shopper
            const prev = prevStatesRef.current[s.id]
            if (prev !== SHOPPER_STATE.PICKING && s.state === SHOPPER_STATE.PICKING) {
                const pos = locationToPixel(s.currentLocation, aisleLayout)
                if (pos) {
                    newP.push({ id: ++_pid, x: pos.x, y: pos.y, color: ZONE_COLOR[s.shopType] || '#fff' })
                }
            }
            prevStatesRef.current[s.id] = s.state
        }
        if (newP.length > 0) {
            setParticles(prev => [...prev, ...newP])
        }
    }, [shoppers])

    const removeParticle = (id) => setParticles(prev => prev.filter(p => p.id !== id))

    return (
        <Layer>
            {/* Pickup burst particles */}
            {particles.map(p => (
                <PickupParticle
                    key={p.id}
                    x={p.x}
                    y={p.y}
                    color={p.color}
                    onDone={() => removeParticle(p.id)}
                />
            ))}

            {/* Shopper dots */}
            {shoppers.map(entry => {
                const s = entry.shopper
                const pos = getShopperPos(s, aisleLayout)
                if (!pos) return null

                return (
                    <ShopperDot
                        key={s.id}
                        shopper={s}
                        x={pos.x}
                        y={pos.y}
                        isSelected={s.id === selectedShopperId}
                        showLabel={showLabels}
                        onSelect={onSelectShopper}
                    />
                )
            })}
        </Layer>
    )
}
