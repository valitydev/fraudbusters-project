package dev.vality.fraudbusters.management.service.clickhouse;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AnalyticsQueryTest {

    private static final String DECLINED = "resultStatus IN ('DECLINE', 'DECLINE_AND_NOTIFY')";

    @Test
    void shouldCountUniqueCheckedPayments() {
        assertThat(AnalyticsQuery.FRAUD_PAYMENTS_COUNT)
                .contains("uniqExact(id) AS count")
                .contains("FROM fraud.events_unique")
                .contains("shopId != 'TEST'")
                .doesNotContain("count(*) AS count");
    }

    @Test
    void shouldCalculateBlockedPaymentMetricsFromInspectionResults() {
        assertThat(List.of(
                AnalyticsQuery.BLOCKED_FRAUD_PAYMENTS_COUNT,
                AnalyticsQuery.BLOCKED_FRAUD_PAYMENTS_COUNT_RATIO,
                AnalyticsQuery.BLOCKED_FRAUD_PAYMENTS_SUM))
                .allSatisfy(query -> assertThat(query)
                        .contains("FROM fraud.events_unique")
                        .contains(DECLINED)
                        .contains("like(shopId, :shopId)")
                        .contains("shopId != 'TEST'")
                        .doesNotContain("errorCode")
                        .doesNotContain("FROM fraud.payment"));
        assertThat(AnalyticsQuery.BLOCKED_FRAUD_PAYMENTS_COUNT_RATIO)
                .contains("uniqExactIf(id, " + DECLINED + ") / uniqExact(id)")
                .contains("if(uniqExact(id) = 0, 0,");
    }

    @Test
    void shouldCalculatePayoutMetricsFromPayoutChecks() {
        assertThat(List.of(
                AnalyticsQuery.FRAUD_PAYOUTS_COUNT,
                AnalyticsQuery.BLOCKED_FRAUD_PAYOUTS_COUNT,
                AnalyticsQuery.BLOCKED_FRAUD_PAYOUTS_COUNT_RATIO,
                AnalyticsQuery.BLOCKED_FRAUD_PAYOUTS_SUM,
                AnalyticsQuery.FRAUD_PAYOUTS_RESULTS_SUMMARY,
                AnalyticsQuery.FRAUD_PAYOUTS_SCORE_SPLIT_COUNT_RATIO))
                .allSatisfy(query -> assertThat(query)
                        .contains("FROM fraud.withdrawal_check")
                        .contains("like(partyId, :partyId)")
                        .contains("like(walletId, :walletId)")
                        .doesNotContain("shopId")
                        .doesNotContain("events_unique"));
        assertThat(AnalyticsQuery.PAYOUT_CURRENCIES).contains("FROM fraud.withdrawal_check");
    }

    @Test
    void shouldListPaymentCurrenciesFromInspectionResults() {
        assertThat(AnalyticsQuery.PAYMENT_CURRENCIES)
                .contains("FROM fraud.events_unique")
                .contains("shopId != 'TEST'")
                .doesNotContain("fraud.payment");
    }

    @Test
    void shouldSumEachBlockedOperationOnce() {
        assertThat(AnalyticsQuery.BLOCKED_FRAUD_PAYOUTS_SUM)
                .contains("any(amount) AS amount")
                .contains("GROUP BY id");
    }

    @Test
    void shouldNotReturnNullRuleForPayoutsWithoutFiredRule() {
        assertThat(AnalyticsQuery.FRAUD_PAYOUTS_RESULTS_SUMMARY).contains("ifNull(checkedRule, '') AS rule");
    }

    @ParameterizedTest
    @EnumSource(AnalyticsOperation.class)
    void shouldRenderAllPlaceholders(AnalyticsOperation operation) {
        assertThat(List.of(
                operation.getCheckedCountQuery(),
                operation.getBlockedCountQuery(),
                operation.getBlockedCountRatioQuery(),
                operation.getBlockedSumQuery(),
                operation.getResultsSummaryQuery(),
                operation.getScoreSplitCountRatioQuery(),
                operation.getCurrenciesQuery()))
                .allSatisfy(query -> assertThat(query)
                        .doesNotContain("{source}")
                        .doesNotContain("{filter}")
                        .doesNotContain("{declined}"));
    }
}
