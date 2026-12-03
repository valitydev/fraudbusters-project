package dev.vality.fraudbusters.notificator.parser;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PeriodParser {

    private static final Pattern DURATION = Pattern.compile("(\\d{1,6})([smhd])");
    private static final Map<String, Long> UNIT_MILLIS = Map.of(
            "s", 1000L,
            "m", 60 * 1000L,
            "h", 60 * 60 * 1000L,
            "d", 24 * 60 * 60 * 1000L);

    public Long parse(String period) {
        Matcher matcher = DURATION.matcher(period == null ? "" : period.strip());
        if (!matcher.matches()) {
            return 0L;
        }
        return Long.parseLong(matcher.group(1)) * UNIT_MILLIS.get(matcher.group(2));
    }

}
