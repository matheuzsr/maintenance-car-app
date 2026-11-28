import type { ApiSchemas, CostReport } from '~/types/api';
import { zonedLocalDateTimeToIso } from '~/utils/date-time';
import { decimalToMinorUnits } from '~/utils/formatters';

type Totals = ApiSchemas['CostTotalsDto'];
type Bucket = ApiSchemas['CostReportBucketDto'];

export function sumCosts(values: readonly string[]): string {
  const cents = values.reduce(
    (total, value) => total + (decimalToMinorUnits(value) ?? 0n),
    0n,
  );
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

function combineTotals(totals: readonly Totals[]): Totals {
  const categories = new Map<
    Totals['expensesByCategory'][number]['category'],
    string[]
  >();
  for (const item of totals.flatMap((entry) => entry.expensesByCategory)) {
    const amounts = categories.get(item.category) ?? [];
    amounts.push(item.total);
    categories.set(item.category, amounts);
  }
  return {
    serviceCost: sumCosts(totals.map((item) => item.serviceCost)),
    additionalExpenses: sumCosts(totals.map((item) => item.additionalExpenses)),
    linkedItemizedExpenses: sumCosts(
      totals.map((item) => item.linkedItemizedExpenses),
    ),
    total: sumCosts(totals.map((item) => item.total)),
    expensesByCategory: Array.from(categories, ([category, amounts]) => ({
      category,
      total: sumCosts(amounts),
    })),
  };
}

export function combineCostReports(
  reports: readonly CostReport[],
): Pick<CostReport, 'summary' | 'buckets'> {
  const byPeriod = new Map<string, Bucket[]>();
  for (const bucket of reports.flatMap((report) => report.buckets)) {
    const entries = byPeriod.get(bucket.period) ?? [];
    entries.push(bucket);
    byPeriod.set(bucket.period, entries);
  }
  return {
    summary: combineTotals(reports.map(({ summary }) => summary)),
    buckets: [...byPeriod.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([period, entries]) => ({ ...combineTotals(entries), period })),
  };
}

export function dashboardCostWindow(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now);
  const year = Number(parts.find(({ type }) => type === 'year')?.value);
  const month = Number(parts.find(({ type }) => type === 'month')?.value);
  const periods = Array.from({ length: 6 }, (_, index) =>
    new Date(Date.UTC(year, month - 6 + index, 1)).toISOString().slice(0, 7),
  );
  return {
    periods,
    from: zonedLocalDateTimeToIso(`${periods[0]}-01T00:00:00`, timeZone),
    to: zonedLocalDateTimeToIso(
      `${new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)}T23:59:59.999`,
      timeZone,
    ),
  };
}
