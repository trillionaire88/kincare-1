import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { FREE, getPlan, planLimits, canAddChild, isUnlimited } from '@/lib/plans'

// Reads the signed-in user's plan from the backend and exposes entitlement
// helpers. The `plan` field lives on the user's profile row (default "free").
//
// SECURITY NOTE: this is client-side UX gating only. The authoritative limit is
// enforced server-side by Postgres RLS + the Stripe webhook that sets `plan`.
export function useEntitlements() {
  const { data, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      try {
        return await api.auth.me()
      } catch {
        return null
      }
    },
    staleTime: 60_000,
  })

  const planId = data?.plan || FREE

  return {
    user: data,
    isLoading,
    planId,
    plan: getPlan(planId),
    limits: planLimits(planId),
    isUnlimited: isUnlimited(planId),
    canAddChild: (currentCount) => canAddChild(planId, currentCount),
  }
}
