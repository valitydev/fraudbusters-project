package dev.vality.fraudbusters.management.service;

import dev.vality.fraudbusters.management.domain.TimeSplitInfo;
import dev.vality.fraudbusters.management.service.clickhouse.AnalyticsOperation;
import dev.vality.fraudbusters.management.service.iface.BaseAnalyticsService;
import dev.vality.fraudbusters.management.service.iface.SqlTimeSplitService;
import dev.vality.fraudbusters.management.service.iface.WarehouseQueryService;
import dev.vality.fraudbusters.management.utils.ResultExtractorUtil;
import dev.vality.fraudbusters.warehouse.Query;
import dev.vality.fraudbusters.warehouse.Result;
import dev.vality.fraudbusters.warehouse.Row;
import dev.vality.swag.fraudbusters.management.model.SplitUnit;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static dev.vality.fraudbusters.management.constant.AnalyticsResultField.*;

@Service
@RequiredArgsConstructor
public class BaseAnalyticsServiceImpl implements BaseAnalyticsService {

    private final WarehouseQueryService warehouseQueryService;
    private final SqlTimeSplitService sqlTimeSplitService;

    @Override
    public Integer getBlockedCount(AnalyticsOperation operation, Map<String, String> params) {
        Result result = execute(params, operation.getBlockedCountQuery());
        return ResultExtractorUtil.getIntegerField(result, COUNT);
    }

    @Override
    public Float getBlockedCountRatio(AnalyticsOperation operation, Map<String, String> params) {
        Result result = execute(params, operation.getBlockedCountRatioQuery());
        return ResultExtractorUtil.getFloatField(result, RATIO);
    }

    @Override
    public Float getBlockedSum(AnalyticsOperation operation, Map<String, String> params) {
        Result result = execute(params, operation.getBlockedSumQuery());
        return ResultExtractorUtil.getFloatField(result, SUM);
    }

    @Override
    public Integer getCheckedCount(AnalyticsOperation operation, Map<String, String> params) {
        Result result = execute(params, operation.getCheckedCountQuery());
        return ResultExtractorUtil.getIntegerField(result, COUNT);
    }

    @Override
    public List<Map<String, String>> getResultsSummary(AnalyticsOperation operation, Map<String, String> params) {
        return rows(execute(params, operation.getResultsSummaryQuery()));
    }

    @Override
    public List<Map<String, String>> getScoreSplitCountRatio(AnalyticsOperation operation,
                                                             Map<String, String> params,
                                                             SplitUnit splitUnit) {
        TimeSplitInfo timeSplitInfo = sqlTimeSplitService.getSplitInfo(splitUnit);
        String statement = String.format(
                operation.getScoreSplitCountRatioQuery(),
                timeSplitInfo.getStatement(),
                timeSplitInfo.getTimeUnit()
        );
        return rows(execute(params, statement));
    }

    @Override
    public List<String> getCurrencies(AnalyticsOperation operation) {
        return execute(null, operation.getCurrenciesQuery()).getValues().stream()
                .map(Row::getValues)
                .flatMap(stringStringMap -> stringStringMap.values().stream())
                .collect(Collectors.toList());
    }

    private Result execute(Map<String, String> params, String statement) {
        Query query = new Query();
        query.setParams(params);
        query.setStatement(statement);
        return warehouseQueryService.execute(query);
    }

    private List<Map<String, String>> rows(Result result) {
        return result.getValues().stream()
                .map(Row::getValues)
                .collect(Collectors.toList());
    }
}
