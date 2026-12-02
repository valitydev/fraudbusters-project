package dev.vality.fraudbusters.management.service.clickhouse;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;

/**
 * Analytics over Fraudbusters inspection results: payments from {@code fraud.events_unique},
 * payouts from {@code fraud.withdrawal_check}. An operation is blocked when the rules declined it,
 * which the inspected processing turns into a {@code fatal} risk score.
 */
@NoArgsConstructor(access = AccessLevel.PRIVATE)
public class AnalyticsQuery {

    private static final String PAYMENT_SOURCE = "fraud.events_unique";
    private static final String PAYOUT_SOURCE = "fraud.withdrawal_check";

    private static final String PAYMENT_FILTER =
            """
                    timestamp >= toDate(:from)
                    AND timestamp <= toDate(:to)
                    AND toDateTime(eventTime) >= toDateTime(:from)
                    AND toDateTime(eventTime) <= toDateTime(:to)
                    AND currency = :currency
                    AND like(partyId, :partyId)
                    AND like(shopId, :shopId)
                    AND shopId != 'TEST'""";

    private static final String PAYOUT_FILTER =
            """
                    timestamp >= toDate(:from)
                    AND timestamp <= toDate(:to)
                    AND toDateTime(eventTime) >= toDateTime(:from)
                    AND toDateTime(eventTime) <= toDateTime(:to)
                    AND currency = :currency
                    AND like(partyId, :partyId)
                    AND like(walletId, :walletId)""";

    private static final String DECLINED = "resultStatus IN ('DECLINE', 'DECLINE_AND_NOTIFY')";

    private static final String CHECKED_COUNT_TEMPLATE =
            """
                    SELECT
                        uniqExact(id) AS count
                    FROM {source}
                    WHERE
                    {filter}
                    """;

    private static final String BLOCKED_COUNT_TEMPLATE =
            """
                    SELECT
                        uniqExactIf(id, {declined}) AS count
                    FROM {source}
                    WHERE
                    {filter}
                    """;

    private static final String BLOCKED_COUNT_RATIO_TEMPLATE =
            """
                    SELECT
                        if(uniqExact(id) = 0, 0, uniqExactIf(id, {declined}) / uniqExact(id)) AS ratio
                    FROM {source}
                    WHERE
                    {filter}
                    """;

    private static final String BLOCKED_SUM_TEMPLATE =
            """
                    SELECT
                        sum(amount) / 100 AS sum
                    FROM
                    (
                        SELECT
                            id,
                            any(amount) AS amount
                        FROM {source}
                        WHERE
                        {filter}
                        AND {declined}
                        GROUP BY id
                    )
                    """;

    private static final String RESULTS_SUMMARY_TEMPLATE =
            """
                    SELECT
                        resultStatus AS status,
                        ifNull(checkedRule, '') AS rule,
                        checkedTemplate AS template,
                        count() AS count,
                        sum(amount / 100) AS sum,
                        count() / (SELECT
                                       count() AS all
                                   FROM {source}
                                   WHERE
                                   {filter}) AS ratio
                    FROM {source}
                    WHERE
                    {filter}
                    GROUP BY status, rule, template
                    """;

    private static final String SCORE_SPLIT_COUNT_RATIO_TEMPLATE =
            """
                    SELECT
                        %2$s,
                        trusted_count * 100 / total_count AS trusted,
                        low_count * 100 / total_count AS low,
                        (total_count - trusted_count - low_count - fatal_count) * 100 / total_count AS high,
                        fatal_count * 100 / total_count AS fatal
                    FROM
                    (
                        SELECT
                            %1$s,
                            countIf(resultStatus = 'TRUST') AS trusted_count,
                            countIf(resultStatus IN ('ACCEPT', 'ACCEPT_AND_NOTIFY', 'NOTIFY')) AS low_count,
                            countIf({declined}) AS fatal_count,
                            count() AS total_count
                        FROM {source}
                        WHERE
                        {filter}
                        GROUP BY %2$s
                        ORDER BY %2$s
                    )
                    """;

    public static final String FRAUD_PAYMENTS_COUNT = payment(CHECKED_COUNT_TEMPLATE);
    public static final String BLOCKED_FRAUD_PAYMENTS_COUNT = payment(BLOCKED_COUNT_TEMPLATE);
    public static final String BLOCKED_FRAUD_PAYMENTS_COUNT_RATIO = payment(BLOCKED_COUNT_RATIO_TEMPLATE);
    public static final String BLOCKED_FRAUD_PAYMENTS_SUM = payment(BLOCKED_SUM_TEMPLATE);
    public static final String FRAUD_PAYMENTS_RESULTS_SUMMARY = payment(RESULTS_SUMMARY_TEMPLATE);
    public static final String FRAUD_PAYMENTS_SCORE_SPLIT_COUNT_RATIO = payment(SCORE_SPLIT_COUNT_RATIO_TEMPLATE);

    public static final String FRAUD_PAYOUTS_COUNT = payout(CHECKED_COUNT_TEMPLATE);
    public static final String BLOCKED_FRAUD_PAYOUTS_COUNT = payout(BLOCKED_COUNT_TEMPLATE);
    public static final String BLOCKED_FRAUD_PAYOUTS_COUNT_RATIO = payout(BLOCKED_COUNT_RATIO_TEMPLATE);
    public static final String BLOCKED_FRAUD_PAYOUTS_SUM = payout(BLOCKED_SUM_TEMPLATE);
    public static final String FRAUD_PAYOUTS_RESULTS_SUMMARY = payout(RESULTS_SUMMARY_TEMPLATE);
    public static final String FRAUD_PAYOUTS_SCORE_SPLIT_COUNT_RATIO = payout(SCORE_SPLIT_COUNT_RATIO_TEMPLATE);

    // Currencies come from the tables the metrics read, so every listed currency has inspection results.
    public static final String PAYMENT_CURRENCIES =
            """
                    SELECT DISTINCT
                        currency
                    FROM fraud.events_unique
                    WHERE shopId != 'TEST'
                    """;

    public static final String PAYOUT_CURRENCIES =
            """
                    SELECT DISTINCT
                        currency
                    FROM fraud.withdrawal_check
                    """;

    private static String payment(String template) {
        return render(template, PAYMENT_SOURCE, PAYMENT_FILTER);
    }

    private static String payout(String template) {
        return render(template, PAYOUT_SOURCE, PAYOUT_FILTER);
    }

    private static String render(String template, String source, String filter) {
        return template
                .replace("{declined}", DECLINED)
                .replace("{source}", source)
                .replace("{filter}", filter);
    }
}
