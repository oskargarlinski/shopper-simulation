export const SIM = {
    TICK_MS: 100,                // real-world ms between ticks
    WALK_SPEED: 1.2,             // metres per second
    PICK_TIME_S: 8,              // base pick time for first unit
    MULTI_PICK_TIME_S: 2,        // extra seconds per additional unit
    SUB_TIME_S: 20,              // seconds to decide on a substitute
    EXCEPTION_PENALTY_S: 30,     // seconds lost on an exception event
    EXCEPTION_CHANCE: 0.05,      // 5% chance per pick
    BAY_WIDTH_M: 0.9,            // metres per bay
    AISLE_WIDTH_M: 2.0,          // corridor width in metres
    TARGET_ITEMS_HOUR: 200,      // KPI target
    TROLLEY_CAPACITY: 150,       // max items (units) per trolley load (volume-based)
    TEMP_TIMEOUT_S: 1800,        // 30 sim-minutes before cold-chain return required
    THINK_TIME_MIN_S: 2,         // minimum shelf-scan think time
    THINK_TIME_RANGE_S: 4,       // random range added on top (2–6s total)
    CONGESTION_SECTION_SIZE: 3,  // bays per congestion section
    CONGESTION_SPEED_2: 0.5,     // speed multiplier at 2 occupants
    CONGESTION_SPEED_3: 0.25,    // speed multiplier at 3+ occupants
    CONGESTION_PENALTY_M: 50,    // equivalent metres penalty per occupant (routing)
    MAIN_CORR_M: 3.2,           // main cross-aisle width in metres (separates the two banks)
    IPH_SNAPSHOT_TICKS: 60,      // record IPH snapshot every N ticks
}

export const TICK_INTERVAL_MS = SIM.TICK_MS
export const SIM_DELTA_S = 1   // simulated seconds per tick
