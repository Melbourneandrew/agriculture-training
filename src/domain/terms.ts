import type { Setup } from "./setup.ts"
export function terms(s: Setup) {
  return {
    settlementTicks: s.finance?.settlementTicks ?? 2,
    annualInterestBps: s.finance?.annualInterestBps ?? 1000,
  }
}
