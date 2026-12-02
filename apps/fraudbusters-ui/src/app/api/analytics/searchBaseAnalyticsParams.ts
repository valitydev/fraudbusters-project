import { AnalyticsOperation } from './analytics-operation';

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
