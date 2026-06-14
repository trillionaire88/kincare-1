import { describe, it, expect } from 'vitest'
import {
  FREE, PRO, ORG,
  getPlan, planLimits, canAddChild, isUnlimited, PLANS,
} from './plans'

describe('plans config', () => {
  it('exposes Free, Pro and Org plans', () => {
    expect(PLANS.map((p) => p.id)).toEqual([FREE, PRO, ORG])
  })

  it('prices everything in AUD (A$ labels) and never invents an Org price', () => {
    expect(getPlan(FREE).priceLabel).toMatch(/A\$0/)
    expect(getPlan(PRO).priceLabel).toMatch(/A\$/)
    expect(getPlan(ORG).priceAud).toBeNull() // custom — must not fabricate a number
  })

  it('defaults unknown/empty plan ids to Free', () => {
    expect(getPlan(undefined).id).toBe(FREE)
    expect(getPlan('nonsense').id).toBe(FREE)
    expect(planLimits('nonsense').maxChildren).toBe(1)
  })
})

describe('canAddChild gating', () => {
  it('Free allows the first child but not a second', () => {
    expect(canAddChild(FREE, 0)).toBe(true)
    expect(canAddChild(FREE, 1)).toBe(false)
    expect(canAddChild(FREE, 5)).toBe(false)
  })

  it('Pro and Org are unlimited', () => {
    expect(canAddChild(PRO, 0)).toBe(true)
    expect(canAddChild(PRO, 50)).toBe(true)
    expect(canAddChild(ORG, 999)).toBe(true)
    expect(isUnlimited(PRO)).toBe(true)
    expect(isUnlimited(ORG)).toBe(true)
    expect(isUnlimited(FREE)).toBe(false)
  })

  it('treats a missing/NaN count as zero (fails safe to allowing the first child only)', () => {
    expect(canAddChild(FREE, undefined)).toBe(true)
    expect(canAddChild(FREE, NaN)).toBe(true)
  })

  it('an unknown plan is gated like Free (least privilege)', () => {
    expect(canAddChild('nonsense', 1)).toBe(false)
  })
})
