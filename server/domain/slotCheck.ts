export interface SlotSnapshot {
  slotDate: string
  maxBouquets: number
  bookedBouquets: number
  maxCraftMinutes: number
  bookedMinutes: number
}

export interface SlotCheckResult {
  slotDate: string
  availableBouquets: number
  availableMinutes: number
  isAvailable: boolean
  reason?: "BOUQUET_CAPACITY_FULL" | "MINUTES_CAPACITY_EXCEEDED"
}

/** Pure check verifying a date slot can accept additional bouquets and craft minutes. */
export function checkSlotAvailability(
  slot: SlotSnapshot,
  requiredCraftMinutes: number,
  bouquetsToAdd = 1
): SlotCheckResult {
  const availableBouquets = Math.max(0, slot.maxBouquets - slot.bookedBouquets)
  const availableMinutes = Math.max(0, slot.maxCraftMinutes - slot.bookedMinutes)

  if (availableBouquets < bouquetsToAdd) {
    return {
      slotDate: slot.slotDate,
      availableBouquets,
      availableMinutes,
      isAvailable: false,
      reason: "BOUQUET_CAPACITY_FULL",
    }
  }

  if (availableMinutes < requiredCraftMinutes) {
    return {
      slotDate: slot.slotDate,
      availableBouquets,
      availableMinutes,
      isAvailable: false,
      reason: "MINUTES_CAPACITY_EXCEEDED",
    }
  }

  return {
    slotDate: slot.slotDate,
    availableBouquets,
    availableMinutes,
    isAvailable: true,
  }
}
