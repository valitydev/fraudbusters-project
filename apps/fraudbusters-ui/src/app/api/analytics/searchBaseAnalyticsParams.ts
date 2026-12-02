export type AnalyticsOperation = 'payments' | 'payouts';

export const ANALYTICS_OPERATIONS: readonly AnalyticsOperation[] = ['payments', 'payouts'];

export function analyticsOperation(value: string | null | undefined): AnalyticsOperation {
    return value === 'payouts' ? 'payouts' : 'payments';
}

export interface SearchBaseAnalyticsParams {
    operation: AnalyticsOperation;
    fromTime: string;
    toTime: string;
    currency: string;
    partyId?: string;
    /** Shop for payments, wallet for payouts. */
    scopeId?: string;
    splitUnit?: string;
}
