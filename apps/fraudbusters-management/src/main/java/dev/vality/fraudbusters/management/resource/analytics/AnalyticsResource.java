package dev.vality.fraudbusters.management.resource.analytics;

import dev.vality.fraudbusters.management.config.FraudAuthorization;
import dev.vality.fraudbusters.management.converter.QueryParamsToAnalyticParamsConverter;
import dev.vality.fraudbusters.management.converter.RowListToFraudResultSummaryListConverter;
import dev.vality.fraudbusters.management.converter.RowListToRiskScoreOffsetCountRatioListConverter;
import dev.vality.fraudbusters.management.service.clickhouse.AnalyticsOperation;
import dev.vality.fraudbusters.management.service.iface.BaseAnalyticsService;
import dev.vality.swag.fraudbusters.management.api.AnalyticsApi;
import dev.vality.swag.fraudbusters.management.model.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import static dev.vality.fraudbusters.management.service.clickhouse.AnalyticsOperation.PAYMENT;
import static dev.vality.fraudbusters.management.service.clickhouse.AnalyticsOperation.PAYOUT;

@Slf4j
@RestController
@RequiredArgsConstructor
public class AnalyticsResource implements AnalyticsApi {

    private final BaseAnalyticsService baseAnalyticsService;
    private final RowListToFraudResultSummaryListConverter fraudResultSummaryListConverter;
    private final RowListToRiskScoreOffsetCountRatioListConverter countRatioListConverter;
    private final QueryParamsToAnalyticParamsConverter paramsConverter;

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<CountResponse> getBlockedFraudPaymentsCount(
            String fromTime,
            String toTime,
            String currency,
            String merchantId,
            String shopId) {
        return blockedCount("getBlockedFraudPaymentsCount", PAYMENT,
                paramsConverter.convertPayment(fromTime, toTime, currency, merchantId, shopId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<CountResponse> getBlockedFraudPayoutsCount(
            String fromTime,
            String toTime,
            String currency,
            String partyId,
            String walletId) {
        return blockedCount("getBlockedFraudPayoutsCount", PAYOUT,
                paramsConverter.convertPayout(fromTime, toTime, currency, partyId, walletId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<RatioResponse> getBlockedFraudPaymentsCountRatio(
            String fromTime,
            String toTime,
            String currency,
            String merchantId,
            String shopId) {
        return blockedCountRatio("getBlockedFraudPaymentsCountRatio", PAYMENT,
                paramsConverter.convertPayment(fromTime, toTime, currency, merchantId, shopId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<RatioResponse> getBlockedFraudPayoutsCountRatio(
            String fromTime,
            String toTime,
            String currency,
            String partyId,
            String walletId) {
        return blockedCountRatio("getBlockedFraudPayoutsCountRatio", PAYOUT,
                paramsConverter.convertPayout(fromTime, toTime, currency, partyId, walletId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<SumResponse> getBlockedFraudPaymentsSum(
            String fromTime,
            String toTime,
            String currency,
            String merchantId,
            String shopId) {
        return blockedSum("getBlockedFraudPaymentsSum", PAYMENT,
                paramsConverter.convertPayment(fromTime, toTime, currency, merchantId, shopId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<SumResponse> getBlockedFraudPayoutsSum(
            String fromTime,
            String toTime,
            String currency,
            String partyId,
            String walletId) {
        return blockedSum("getBlockedFraudPayoutsSum", PAYOUT,
                paramsConverter.convertPayout(fromTime, toTime, currency, partyId, walletId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<CountResponse> getFraudPaymentsCount(
            String fromTime,
            String toTime,
            String currency,
            String merchantId,
            String shopId) {
        return checkedCount("getFraudPaymentsCount", PAYMENT,
                paramsConverter.convertPayment(fromTime, toTime, currency, merchantId, shopId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<CountResponse> getFraudPayoutsCount(
            String fromTime,
            String toTime,
            String currency,
            String partyId,
            String walletId) {
        return checkedCount("getFraudPayoutsCount", PAYOUT,
                paramsConverter.convertPayout(fromTime, toTime, currency, partyId, walletId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<FraudResultListSummaryResponse> getFraudPaymentsResultsSummary(
            String fromTime,
            String toTime,
            String currency,
            String merchantId,
            String shopId) {
        return resultsSummary("getFraudPaymentsResultsSummary", PAYMENT,
                paramsConverter.convertPayment(fromTime, toTime, currency, merchantId, shopId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<FraudResultListSummaryResponse> getFraudPayoutsResultsSummary(
            String fromTime,
            String toTime,
            String currency,
            String partyId,
            String walletId) {
        return resultsSummary("getFraudPayoutsResultsSummary", PAYOUT,
                paramsConverter.convertPayout(fromTime, toTime, currency, partyId, walletId));
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<SplitRiskScoreCountRatioResponse> getFraudPaymentsScoreSplitCountRatio(
            String fromTime,
            String toTime,
            String currency,
            String splitUnit,
            String merchantId,
            String shopId) {
        return scoreSplitCountRatio("getFraudPaymentsScoreSplitCountRatio", PAYMENT,
                paramsConverter.convertPayment(fromTime, toTime, currency, merchantId, shopId), splitUnit);
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<SplitRiskScoreCountRatioResponse> getFraudPayoutsScoreSplitCountRatio(
            String fromTime,
            String toTime,
            String currency,
            String splitUnit,
            String partyId,
            String walletId) {
        return scoreSplitCountRatio("getFraudPayoutsScoreSplitCountRatio", PAYOUT,
                paramsConverter.convertPayout(fromTime, toTime, currency, partyId, walletId), splitUnit);
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<ListResponse> getCurrencies() {
        return currencies("getCurrencies", PAYMENT);
    }

    @Override
    @PreAuthorize(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER)
    public ResponseEntity<ListResponse> getPayoutCurrencies() {
        return currencies("getPayoutCurrencies", PAYOUT);
    }

    private ResponseEntity<CountResponse> blockedCount(String method, AnalyticsOperation operation,
                                                       Map<String, String> params) {
        log.info("-> {} with params: {}", method, params);
        Integer count = baseAnalyticsService.getBlockedCount(operation, params);
        log.info("<- {} result: {}", method, count);
        return ResponseEntity.ok(new CountResponse().count(count));
    }

    private ResponseEntity<RatioResponse> blockedCountRatio(String method, AnalyticsOperation operation,
                                                            Map<String, String> params) {
        log.info("-> {} with params: {}", method, params);
        Float ratio = baseAnalyticsService.getBlockedCountRatio(operation, params);
        log.info("<- {} result: {}", method, ratio);
        return ResponseEntity.ok(new RatioResponse().ratio(ratio));
    }

    private ResponseEntity<SumResponse> blockedSum(String method, AnalyticsOperation operation,
                                                   Map<String, String> params) {
        log.info("-> {} with params: {}", method, params);
        Float sum = baseAnalyticsService.getBlockedSum(operation, params);
        log.info("<- {} result: {}", method, sum);
        return ResponseEntity.ok(new SumResponse().sum(sum));
    }

    private ResponseEntity<CountResponse> checkedCount(String method, AnalyticsOperation operation,
                                                       Map<String, String> params) {
        log.info("-> {} with params: {}", method, params);
        Integer count = baseAnalyticsService.getCheckedCount(operation, params);
        log.info("<- {} result: {}", method, count);
        return ResponseEntity.ok(new CountResponse().count(count));
    }

    private ResponseEntity<FraudResultListSummaryResponse> resultsSummary(String method,
                                                                          AnalyticsOperation operation,
                                                                          Map<String, String> params) {
        log.info("-> {} with params: {}", method, params);
        List<Map<String, String>> rows = baseAnalyticsService.getResultsSummary(operation, params);
        List<FraudResultSummary> fraudResultSummaries = fraudResultSummaryListConverter.convert(rows);
        log.info("<- {} result: {}", method, logList(fraudResultSummaries));
        return ResponseEntity.ok(new FraudResultListSummaryResponse().result(fraudResultSummaries));
    }

    private ResponseEntity<SplitRiskScoreCountRatioResponse> scoreSplitCountRatio(String method,
                                                                                  AnalyticsOperation operation,
                                                                                  Map<String, String> params,
                                                                                  String splitUnit) {
        log.info("-> {} with params: {}", method, params);
        SplitUnit unit = SplitUnit.fromValue(splitUnit);
        List<Map<String, String>> rows = baseAnalyticsService.getScoreSplitCountRatio(operation, params, unit);
        List<RiskScoreOffsetCountRatio> offsetCountRatios = countRatioListConverter.convert(rows, unit);
        log.info("<- {} result: {}", method, logList(offsetCountRatios));
        return ResponseEntity.ok(
                new SplitRiskScoreCountRatioResponse()
                        .splitUnit(unit)
                        .offsetCountRatios(offsetCountRatios)
        );
    }

    private ResponseEntity<ListResponse> currencies(String method, AnalyticsOperation operation) {
        log.info("-> {}", method);
        List<String> currencies = baseAnalyticsService.getCurrencies(operation);
        log.info("<- {} result: {}", method, logList(currencies));
        return ResponseEntity.ok(new ListResponse().result(currencies));
    }

    private <T> String logList(List<T> list) {
        if (list.isEmpty()) {
            return "{}";
        }
        return list.stream()
                .map(Objects::toString)
                .collect(Collectors.joining(",\n"));
    }
}
