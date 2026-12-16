import { describe, it, expect } from 'vitest'
import {
  checkoutBlockReason,
  customerParams,
} from '../../supabase/functions/_shared/checkout.ts'

describe('create-checkout-session rules', () => {
  it('refuses a second checkout while a paid subscription is live', () => {
    expect(checkoutBlockReason({ plan: 'pro', subscription_status: 'active' })).toMatch(/already/)
    expect(checkoutBlockReason({ plan: 'pro', subscription_status: 'past_due' })).toMatch(/already/)
  })

  it('allows checkout for free, cancelled or brand-new carers', () => {
    expect(checkoutBlockReason({ plan: 'free', subscription_status: null })).toBeNull()
    expect(checkoutBlockReason({ plan: 'free', subscription_status: 'canceled' })).toBeNull()
    expect(checkoutBlockReason(null)).toBeNull()
  })

  it('reuses the saved Stripe customer instead of creating another', () => {
    expect(customerParams({ stripe_customer_id: 'cus_123' }, 'a@b.c')).toEqual({ customer: 'cus_123' })
    expect(customerParams({ stripe_customer_id: null }, 'a@b.c')).toEqual({ customer_email: 'a@b.c' })
    expect(customerParams({ stripe_customer_id: 'not-a-customer' }, 'a@b.c')).toEqual({ customer_email: 'a@b.c' })
    expect(customerParams(null, undefined)).toEqual({})
  })
})
