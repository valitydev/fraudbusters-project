import { AnalyticsOperation } from '../../../../api/analytics';

export interface AnalyticsOperationLabels {
    /** Switch option and report value. */
    title: string;
    /** Plural noun in sentences: "payments". */
    noun: string;
    party: string;
    partyPlaceholder: string;
    scope: string;
    scopePlaceholder: string;
    /** Rule result statuses a template of this operation can return. */
    statuses: string[];
    blockedDefinition: string;
}

const blockedDefinition = (noun: string) =>
    `${noun} that fraud rules declined (decline or decline_and_notify): processing receives a fatal risk score ` +
    'and rejects them. Counted from inspection results, so a fallback risk score applied by processing ' +
    'after an inspection timeout is not included.';

export const ANALYTICS_OPERATION_LABELS: Record<AnalyticsOperation, AnalyticsOperationLabels> = {
    payments: {
        title: 'Payments',
        noun: 'payments',
        party: 'Merchant',
        partyPlaceholder: 'Merchant ID (e.g. party-wb-id)',
        scope: 'Shop',
        scopePlaceholder: 'Shop ID (e.g. shop-wb-id)',
        statuses: ['All', 'decline', 'three_ds', 'accept', 'trust'],
        blockedDefinition: blockedDefinition('Payments'),
    },
    payouts: {
        title: 'Payouts',
        noun: 'payouts',
        party: 'Party',
        partyPlaceholder: 'Party ID (e.g. party-wb-id)',
        scope: 'Wallet',
        scopePlaceholder: 'Wallet ID (e.g. wallet-wb-id)',
        statuses: ['All', 'decline', 'accept', 'trust'],
        blockedDefinition: blockedDefinition('Payouts'),
    },
};
