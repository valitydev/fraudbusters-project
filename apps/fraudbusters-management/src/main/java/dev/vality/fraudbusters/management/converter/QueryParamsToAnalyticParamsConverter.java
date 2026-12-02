package dev.vality.fraudbusters.management.converter;

import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Map;

import static dev.vality.fraudbusters.management.constant.AnalyticsQueryParam.*;

@Component
public class QueryParamsToAnalyticParamsConverter {

    private static final String ALL_MATCH_SYMBOL = "%";

    public Map<String, String> convertPayment(String fromTime,
                                              String toTime,
                                              String currency,
                                              String merchantId,
                                              String shopId) {
        return Map.of(
                FROM, fromTime,
                TO, toTime,
                CURRENCY, currency,
                PARTY_ID, orAll(merchantId),
                SHOP_ID, orAll(shopId));
    }

    public Map<String, String> convertPayout(String fromTime,
                                             String toTime,
                                             String currency,
                                             String partyId,
                                             String walletId) {
        return Map.of(
                FROM, fromTime,
                TO, toTime,
                CURRENCY, currency,
                PARTY_ID, orAll(partyId),
                WALLET_ID, orAll(walletId));
    }

    private String orAll(String value) {
        return StringUtils.hasLength(value) ? value : ALL_MATCH_SYMBOL;
    }
}
