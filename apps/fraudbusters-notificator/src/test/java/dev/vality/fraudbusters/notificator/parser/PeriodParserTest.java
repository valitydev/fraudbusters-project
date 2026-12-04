package dev.vality.fraudbusters.notificator.parser;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PeriodParserTest {

    private final PeriodParser parser = new PeriodParser();

    @ParameterizedTest
    @CsvSource({
            "1s, 1000",
            "1m, 60000",
            "10m, 600000",
            "60m, 3600000",
            "1h, 3600000",
            "1d, 86400000",
            "7d, 604800000",
            "30d, 2592000000"
    })
    void parsesDurationsUsedByUiAndTemplates(String value, long millis) {
        assertEquals(millis, parser.parse(value));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"m", "10", "10w", "-1m", "1.5h", "10 m"})
    void returnsZeroForValuesThatAreNotDurations(String value) {
        assertEquals(0L, parser.parse(value));
    }
}
