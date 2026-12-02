package dev.vality.fraudbusters.management.service.iface;

import dev.vality.fraudbusters.management.service.clickhouse.AnalyticsOperation;
import dev.vality.swag.fraudbusters.management.model.SplitUnit;

import java.util.List;
import java.util.Map;

public interface BaseAnalyticsService {

    Integer getBlockedCount(AnalyticsOperation operation, Map<String, String> params);

    Float getBlockedCountRatio(AnalyticsOperation operation, Map<String, String> params);

    Float getBlockedSum(AnalyticsOperation operation, Map<String, String> params);

    Integer getCheckedCount(AnalyticsOperation operation, Map<String, String> params);

    List<Map<String, String>> getResultsSummary(AnalyticsOperation operation, Map<String, String> params);

    List<Map<String, String>> getScoreSplitCountRatio(AnalyticsOperation operation,
                                                      Map<String, String> params,
                                                      SplitUnit splitUnit);

    List<String> getCurrencies(AnalyticsOperation operation);

}
