package dev.vality.fraudbusters.notificator.service.factory;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TelegramReportFormatterTest {

    private final TelegramReportFormatter formatter = new TelegramReportFormatter();

    @Test
    void reportsNoRowsAsComplete() {
        var report = formatter.format("> 4kk RUB by cardToken 90 days", "<>", List.of());

        assertEquals("<b>&gt; 4kk RUB by cardToken 90 days</b>\nNo matching rows.", report.text());
        assertTrue(report.complete());
    }

    @Test
    void rendersNarrowResultAsTableWithRightAlignedNumbers() {
        var report = formatter.format("Limits", "<>", List.of(
                row("cardToken", "tok-1", "sm", "4200000"),
                row("cardToken", "token-22", "sm", "15.5")));

        assertEquals("""
                <b>Limits</b>
                <i>2 rows</i>

                <pre>┌───────────┬─────────┐
                │ cardToken │      sm │
                ├───────────┼─────────┤
                │ tok-1     │ 4200000 │
                │ token-22  │    15.5 │
                └───────────┴─────────┘</pre>""", report.text());
        assertTrue(report.complete());
    }

    @Test
    void rendersSingleRowAsCardEvenWhenItIsNarrow() {
        var report = formatter.format("Fingerprints", "<>", List.of(row("fingerprint", "fp-1", "cnt", "316", "t", "")));

        assertEquals("""
                <b>Fingerprints</b>

                <blockquote>fingerprint: <b>fp-1</b>
                cnt: <b>316</b>
                t: <b>—</b></blockquote>""", report.text());
        assertTrue(report.complete());
    }

    @Test
    void rendersWideResultAsCardsAndEscapesHtml() {
        var report = formatter.format("Shops", "Shops <b>new</b> & old", List.of(
                row("shopId", "shop-with-a-really-long-identifier", "partyId", "party-with-a-long-identifier"),
                row("shopId", "second-shop-with-a-long-identifier", "partyId", "<party>")));

        assertEquals("""
                <b>Shops</b>
                Shops &lt;b&gt;new&lt;/b&gt; &amp; old
                <i>2 rows</i>

                <blockquote>shopId: <b>shop-with-a-really-long-identifier</b>
                partyId: <b>party-with-a-long-identifier</b></blockquote>
                <blockquote>shopId: <b>second-shop-with-a-long-identifier</b>
                partyId: <b>&lt;party&gt;</b></blockquote>""", report.text());
        assertTrue(report.complete());
    }

    @Test
    void showsFirstRowsAndAsksForCsvWhenResultIsLong() {
        List<Map<String, String>> rows = new ArrayList<>();
        IntStream.range(0, 25).forEach(i -> rows.add(row("cardToken", "tok-" + i)));

        var report = formatter.format("Cards", null, rows);

        assertFalse(report.complete());
        assertTrue(report.text().contains("<i>25 rows</i>"));
        assertTrue(report.text().contains("tok-9"));
        assertFalse(report.text().contains("tok-10"));
        assertTrue(report.text().endsWith("<i>Showing 10 of 25 rows. The full result is in the attached CSV.</i>"));
    }

    @Test
    void longDescriptionReducesTheNumberOfRowsShown() {
        var rows = IntStream.range(0, 10).mapToObj(i -> row("value", "x".repeat(23) + i)).toList();

        var report = formatter.format("Report", "a".repeat(2750), rows);

        assertFalse(report.complete());
        assertTrue(report.text().contains("<i>Showing 3 of 10 rows."));
    }

    @Test
    void keepsMessageWithinTelegramLimit() {
        String longValue = "x".repeat(200);
        List<Map<String, String>> rows = new ArrayList<>();
        IntStream.range(0, 10).forEach(i -> rows.add(row("a", longValue, "b", longValue, "c", longValue,
                "d", longValue, "e", longValue, "f", longValue, "g", longValue, "h", longValue)));

        var report = formatter.format("Wide", "", rows);

        assertFalse(report.complete());
        assertTrue(report.text().length() < 4096, "length " + report.text().length());
    }

    private static Map<String, String> row(String... keyValues) {
        Map<String, String> row = new LinkedHashMap<>();
        for (int i = 0; i < keyValues.length; i += 2) {
            row.put(keyValues[i], keyValues[i + 1]);
        }
        return row;
    }
}
