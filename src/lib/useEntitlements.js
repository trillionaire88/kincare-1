import { useQuery } from '@tanstack/react-query'
import { base44 } from '@/api/base44Client'
import { FREE, getPlan, planLimits, canAddChild, isUnlimited } from '@/lib/plans'

// Reads the signed-in user's plan from Base44 and exposes entitlement helpers.
// The `plan` field lives on the Base44 User entity (default "free").
//
// SECURITY NOTE: this is client-side UX gating only. The authoritative limit
// must also be enforced server-side via Base44 entity permissions/rules — a
// determined client can call the API directly. See the reports' residual risks.
export function useEntitlements() {
  const { data, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      try {
        return await base44.auth.me()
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
