export const SHOPPER_STATE = {
    IDLE: 'IDLE',
    WALKING: 'WALKING',
    THINKING: 'THINKING',           // shelf-scan pause before picking
    PICKING: 'PICKING',
    SUBSTITUTING: 'SUBSTITUTING',
    WAITING: 'WAITING',             // slowed by congestion
    RETURNING: 'RETURNING',         // walking back to staging (full trolley)
    EXCEPTION: 'EXCEPTION',         // query / damaged / wrong location
    COMPLETE: 'COMPLETE',
}
