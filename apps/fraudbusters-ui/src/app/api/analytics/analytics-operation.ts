export type AnalyticsOperation = 'payments' | 'payouts';

export const ANALYTICS_OPERATIONS: readonly AnalyticsOperation[] = ['payments', 'payouts'];

export function analyticsOperation(value: string | null | undefined): AnalyticsOperation {
    return value === 'payouts' ? 'payouts' : 'payments';
}
