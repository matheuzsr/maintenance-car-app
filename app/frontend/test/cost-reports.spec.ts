import { describe, expect, it } from 'vitest';
import type { CostReport } from '~/types/api';
import { combineCostReports, dashboardCostWindow } from '~/utils/cost-reports';

describe('cost reports', () => {
  it('merges periods and categories with exact cents and keeps linked expenses out of totals', () => {
    const summary: CostReport['summary'] = {
      total: '100.10',
      serviceCost: '100.00',
      additionalExpenses: '0.10',
      linkedItemizedExpenses: '4.99',
      expensesByCategory: [{ category: 'PARTS', total: '4.99' }],
    };
    const report: CostReport = {
      vehicleId: 'first',
      period: 'monthly',
      timezone: 'America/Sao_Paulo',
      from: null,
      to: null,
      summary,
      buckets: [{ ...summary, period: '2026-11' }],
    };
    const result = combineCostReports([
      report,
      { ...report, vehicleId: 'second' },
    ]);
    expect(result.summary).toEqual({
      total: '200.20',
      serviceCost: '200.00',
      additionalExpenses: '0.20',
      linkedItemizedExpenses: '9.98',
      expensesByCategory: [{ category: 'PARTS', total: '9.98' }],
    });
    expect(result.buckets).toEqual([{ ...result.summary, period: '2026-11' }]);
  });

  it('uses the user month at a UTC month boundary', () => {
    expect(
      dashboardCostWindow(
        new Date('2027-01-01T01:30:00Z'),
        'America/Sao_Paulo',
      ),
    ).toEqual({
      periods: [
        '2026-07',
        '2026-08',
        '2026-09',
        '2026-10',
        '2026-11',
        '2026-12',
      ],
      from: '2026-07-01T03:00:00.000Z',
      to: '2027-01-01T02:59:59.999Z',
    });
  });
});
