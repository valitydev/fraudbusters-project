package dev.vality.fraudbusters.management.service.clickhouse;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import static dev.vality.fraudbusters.management.service.clickhouse.AnalyticsQuery.*;

@Getter
@RequiredArgsConstructor
public enum AnalyticsOperation {

    PAYMENT(
            FRAUD_PAYMENTS_COUNT,
            BLOCKED_FRAUD_PAYMENTS_COUNT,
            BLOCKED_FRAUD_PAYMENTS_COUNT_RATIO,
            BLOCKED_FRAUD_PAYMENTS_SUM,
            FRAUD_PAYMENTS_RESULTS_SUMMARY,
            FRAUD_PAYMENTS_SCORE_SPLIT_COUNT_RATIO,
            PAYMENT_CURRENCIES),
    PAYOUT(
            FRAUD_PAYOUTS_COUNT,
            BLOCKED_FRAUD_PAYOUTS_COUNT,
            BLOCKED_FRAUD_PAYOUTS_COUNT_RATIO,
            BLOCKED_FRAUD_PAYOUTS_SUM,
            FRAUD_PAYOUTS_RESULTS_SUMMARY,
            FRAUD_PAYOUTS_SCORE_SPLIT_COUNT_RATIO,
            PAYOUT_CURRENCIES);

    private final String checkedCountQuery;
    private final String blockedCountQuery;
    private final String blockedCountRatioQuery;
    private final String blockedSumQuery;
    private final String resultsSummaryQuery;
    private final String scoreSplitCountRatioQuery;
    private final String currenciesQuery;
}
