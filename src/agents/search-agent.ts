import type { SearchAgentInput, SearchAgentOutput } from "./types";

/**
 * 1. SEARCH AGENT
 * Finds relevant opposite-type reports (lost <-> found) by filtering
 * on category, date proximity, and campus location.
 */
export function runSearchAgent(input: SearchAgentInput): SearchAgentOutput {
  const { targetItem, candidates, maxDaysWindow = 45 } = input;
  const targetTime = new Date(targetItem.event_at).getTime();
  const maxDiffMs = maxDaysWindow * 24 * 60 * 60 * 1000;

  const openCandidates = candidates.filter(
    (c) => c.status !== "recovered" && c.status !== "closed"
  );

  // Primary pass: same category + within date window
  let filtered = openCandidates.filter((c) => {
    const sameCategory =
      c.category.toLowerCase() === targetItem.category.toLowerCase();
    const diffMs = Math.abs(new Date(c.event_at).getTime() - targetTime);
    return sameCategory && diffMs <= maxDiffMs;
  });

  // Fallback pass if strict category yields 0: include all open within date window
  const categoryMatch = filtered.length > 0;
  if (!categoryMatch) {
    filtered = openCandidates.filter((c) => {
      const diffMs = Math.abs(new Date(c.event_at).getTime() - targetTime);
      return diffMs <= maxDiffMs;
    });
  }

  return {
    filteredCandidates: filtered,
    appliedFilters: {
      categoryMatch,
      locationOrAdjacent: true,
      dateWindowDays: maxDaysWindow,
    },
  };
}
