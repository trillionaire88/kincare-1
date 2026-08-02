import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ArrowLeft, Heart, Loader2 } from 'lucide-react'
import { PLANS, FREE, ORG } from '@/lib/plans'
import { startCheckout, isStripeConfigured } from '@/lib/checkout'
import { useEntitlements } from '@/lib/useEntitlements'
import { CONTACT, copyrightLine } from '@/config/app'
import { Button } from '@/components/ui/button'

export default function Pricing() {
  const { user, planId: currentPlan } = useEntitlements()
  const navigate = useNavigate()
  const signedIn = Boolean(user)
  const [pendingPlan, setPendingPlan] = useState(null)
  const [error, setError] = useState('')

  const handleSelect = async (plan) => {
    setError('')
    if (plan.id === FREE) {
      if (!signedIn) {
        // "Get started" for a visitor = create an account.
        navigate('/login')
        return
      }
      // There is no self-serve downgrade; be honest and open a support email.
      window.location.href = `mailto:${CONTACT.supportEmail}?subject=KinCare%20downgrade%20request`
      return
    }
    if (plan.id === ORG) {
      window.location.href = `mailto:${CONTACT.supportEmail}?subject=KinCare%20for%20organisations`
      return
    }
    if (!signedIn) {
      // Checkout needs an account; send them to sign in and come back here.
      navigate(`/login?next=${encodeURIComponent('/pricing')}`)
      return
    }
    try {
      setPendingPlan(plan.id)
      await startCheckout(plan.id)
    } catch (e) {
      setError(e.message || 'Could not start checkout. Please try again.')
    } finally {
      setPendingPlan(null)
    }
  }

  return (
    <div className="min-h-screen pb-16">
      <div className="sticky top-0 z-10 bg-card border-b border-border px-4 py-3 flex items-center gap-3">
        <Link
          to={signedIn ? '/settings' : '/welcome'}
          aria-label={signedIn ? 'Back to settings' : 'Back to the KinCare home page'}
          className="p-1 rounded-lg hover:bg-muted"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
        <h1 className="text-base font-semibold text-foreground">Plans &amp; pricing</h1>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-6">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <Heart className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground font-merriweather">Choose your plan</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Free forever for one child. Prices in Australian dollars, GST inclusive where applicable.
          </p>
        </div>

        {!isStripeConfigured() && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Payments are in test/setup mode. Upgrades are not yet chargeable until Stripe keys are configured.
          </div>
        )}
        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {PLANS.map((plan) => {
            // Only a signed-in carer HAS a current plan; visitors see plain CTAs.
            const isCurrent = signedIn && plan.id === currentPlan
            const freeDowngrade = plan.id === FREE && signedIn && currentPlan !== FREE
            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 bg-card ${
                  plan.highlighted ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-foreground">{plan.priceLabel}</span>
                    {plan.priceSuffix && (
                      <span className="text-sm text-muted-foreground">{plan.priceSuffix}</span>
                    )}
                  </div>
                </div>
                {plan.annualLabel && (
                  <p className="text-xs text-muted-foreground mt-0.5">or {plan.annualLabel}</p>
                )}
                <p className="text-sm text-muted-foreground mt-2">{plan.blurb}</p>

                <ul className="mt-4 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5">
                  {isCurrent ? (
                    <Button disabled className="w-full" variant="outline">
                      Your current plan
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      variant={plan.highlighted ? 'default' : 'outline'}
                      disabled={pendingPlan === plan.id}
                      onClick={() => handleSelect(plan)}
                    >
                      {pendingPlan === plan.id ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Starting checkout…
                        </>
                      ) : freeDowngrade ? (
                        'Contact us to downgrade'
                      ) : (
                        plan.cta
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <p className="text-[11px] text-muted-foreground text-center mt-6">
          Cancel anytime. Your records are always yours — export them at any time from Settings.
        </p>
        <p className="text-[10px] text-muted-foreground text-center mt-4">{copyrightLine}</p>
      </div>
    </div>
  )
}
