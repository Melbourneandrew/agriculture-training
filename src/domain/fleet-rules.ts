export const fleetRules = {
  tankLitres: 300,
  payloadGrams: 20_000_000,
  conditionBps: 10_000,
  defaultKmPerTransitTick: 100,
  loadedLitresPer100Km: 30,
  emptyLitresPer100Km: 20,
  wearBpsPerTick: 10,
  fuelCentsPerLitre: 150,
  repairCentsPerBps: 2,
} as const
