export const planIds = ["photo", "coffee", "walk"] as const;
export type PlanId = (typeof planIds)[number];

export const noPlans: PlanId[] = [];
export function parsePlans(raw: string | null): PlanId[] {
  if (raw === null) return noPlans;
  const ids: unknown = JSON.parse(raw);
  if (!Array.isArray(ids) || ids.length > planIds.length)
    throw new TypeError("Invalid plan list");
  const plans: PlanId[] = [];
  for (const id of ids) {
    const plan = planIds.find((key) => key === id);
    if (!plan || plans.includes(plan))
      throw new TypeError("Invalid saved plan");
    plans.push(plan);
  }
  return plans;
}
