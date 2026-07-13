import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { FREE, getPlan, planLimits, canAddChild, isUnlimited } from '@/lib/plans'

// Reads the signed-in user's plan from the backend and exposes entitlement
// helpers. The `plan` field lives on the user's profile row (default "free").
//
// SECURITY NOTE: this is client-side UX gating only. The authoritative limit is
// the enforce_child_limit() BEFORE INSERT trigger on public.children
// (supabase/migrations/0003_enforce_child_limit.sql), which reads the plan the
// Stripe webhook writes to profiles.plan. Never rely on this hook for security.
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
