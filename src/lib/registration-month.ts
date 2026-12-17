import type { createServerClient } from '@/lib/supabase/server';
import { MONTH_TO_NUMBER } from '@/lib/months';

/**
 * How many months back a registration can still be for. A form submitted on
 * 2 February for "janeiro" is a late January registration, not one for next
 * January. Anything further back than this rolls forward to next year.
 */
const LATE_SUBMISSION_MONTHS = 2;

function lisbonYearMonth(date: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  return {
    year: parseInt(parts.find((p) => p.type === 'year')!.value, 10),
    month: parseInt(parts.find((p) => p.type === 'month')!.value, 10),
  };
}

/**
 * The year of the month a family registered for. Tally only sends the month
 * name ("janeiro"), so the year has to be inferred from when the form was
 * submitted: a "janeiro" form sent in December is for next January.
 */
export function inferRegistrationYear(mes: string | null, submittedAt: string | null): number {
  const parsed = submittedAt ? new Date(submittedAt) : new Date();
  const submitted = lisbonYearMonth(Number.isNaN(parsed.getTime()) ? new Date() : parsed);
  const target = mes ? MONTH_TO_NUMBER[mes.trim().toLowerCase()] : undefined;
  if (!target) return submitted.year;

  const diff = target - submitted.month;
  if (diff < -LATE_SUBMISSION_MONTHS) return submitted.year + 1;
  if (diff > 12 - LATE_SUBMISSION_MONTHS - 1) return submitted.year - 1;
  return submitted.year;
}

/**
 * The months row for this registration, created if it doesn't exist yet so a
 * registration is never filed under a different month.
 */
export async function resolveMonthId(
  supabase: ReturnType<typeof createServerClient>,
  mes: string | null,
  year: number,
): Promise<string | null> {
  const monthNumber = mes ? MONTH_TO_NUMBER[mes.trim().toLowerCase()] : undefined;
  if (!monthNumber) return null;

  const { data: exact } = await supabase
    .from('months')
    .select('id')
    .eq('year', year)
    .eq('month', monthNumber)
    .maybeSingle();

  if (exact) return exact.id;

  const { data: created } = await supabase
    .from('months')
    .insert({ year, month: monthNumber, status: 'active' })
    .select('id')
    .single();

  if (created) return created.id;

  // Two submissions for a new month can race to create it; the loser re-reads.
  const { data: raced } = await supabase
    .from('months')
    .select('id')
    .eq('year', year)
    .eq('month', monthNumber)
    .maybeSingle();

  return raced?.id ?? null;
}
