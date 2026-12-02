import { AnalyticsOperation } from './analytics-operation';

export interface SearchBaseAnalyticsParams {
    operation: AnalyticsOperation;
    fromTime: string;
    toTime: string;
    currency: string;
    partyId?: string;
    scopeId?: string;
    splitUnit?: string;
}
