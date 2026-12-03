package dev.vality.fraudbusters.notificator.parser;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parses a duration such as {@code 10m}, {@code 60m}, {@code 7d} or {@code 30d}: a positive number followed by
 * {@code s}, {@code m}, {@code h} or {@code d}.
 */
@Service
public class PeriodParser {

    private static final Pattern DURATION = Pattern.compile("(\\d{1,6})([smhd])");
    private static final Map<String, Long> UNIT_MILLIS = Map.of(
            "s", 1000L,
            "m", 60 * 1000L,
            "h", 60 * 60 * 1000L,
            "d", 24 * 60 * 60 * 1000L);

    /**
     * Returns the duration in milliseconds, or 0 when the value is not a duration.
     */
    public Long parse(String period) {
        Matcher matcher = DURATION.matcher(period == null ? "" : period.strip());
        if (!matcher.matches()) {
            return 0L;
        }
        return Long.parseLong(matcher.group(1)) * UNIT_MILLIS.get(matcher.group(2));
    }

}
