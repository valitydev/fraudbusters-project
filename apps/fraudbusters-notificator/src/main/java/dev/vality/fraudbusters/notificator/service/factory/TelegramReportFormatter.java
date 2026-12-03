package dev.vality.fraudbusters.notificator.service.factory;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Renders a notification report as a Telegram HTML message, so the result can be read in the chat
 * without opening the CSV. Narrow results become a monospace table, wide ones a list of rows.
 */
@Component
public class TelegramReportFormatter {

    static final int MAX_ROWS = 10;
    // Telegram allows 4096 characters per message; keep room for the header and footer.
    static final int MAX_BODY_LENGTH = 3000;
    static final int MAX_TABLE_WIDTH = 40;
    static final int MAX_TABLE_CELL = 24;
    static final int MAX_LIST_VALUE = 64;

    private static final String SKELETON_PLACEHOLDER = "<>";
    private static final Pattern NUMBER = Pattern.compile("-?\\d+(\\.\\d+)?");

    /**
     * @param subject     notification subject, shown as the title
     * @param description template text; blank or the {@code <>} placeholder is left out
     * @param rows        query result
     */
    public TelegramReport format(String subject, String description, List<Map<String, String>> rows) {
        List<Map<String, String>> result = rows == null ? List.of() : rows;
        StringBuilder text = new StringBuilder("<b>").append(escape(subject)).append("</b>\n");
        String about = description == null ? "" : description.replace(SKELETON_PLACEHOLDER, "").strip();
        if (!about.isEmpty()) {
            text.append(escape(about)).append('\n');
        }
        if (result.isEmpty()) {
            return new TelegramReport(text.append("No matching rows.").toString(), true);
        }
        text.append("Rows: ").append(result.size()).append("\n\n");

        List<String> columns = columns(result);
        List<Integer> widths = tableWidths(columns, result);
        String body;
        int shown;
        if (tableWidth(widths) <= MAX_TABLE_WIDTH) {
            List<Boolean> numeric = columns.stream().map(column -> isNumeric(column, result)).toList();
            List<String> lines = new ArrayList<>();
            lines.add(tableLine(columns, widths, numeric));
            lines.add(String.join("  ", widths.stream().map("-"::repeat).toList()));
            shown = appendWithinBudget(lines, result.stream()
                    .map(row -> tableLine(values(columns, row), widths, numeric))
                    .toList(), "\n");
            body = "<pre>" + escape(String.join("\n", lines)) + "</pre>";
        } else {
            List<String> blocks = new ArrayList<>();
            List<String> rendered = new ArrayList<>();
            for (int i = 0; i < result.size(); i++) {
                rendered.add(listBlock(i + 1, columns, result.get(i)));
            }
            shown = appendWithinBudget(blocks, rendered, "\n\n");
            body = String.join("\n\n", blocks);
        }
        text.append(body);
        boolean complete = shown == result.size();
        if (!complete) {
            text.append("\n\n<i>Showing ").append(shown).append(" of ").append(result.size())
                    .append(" rows. The full result is in the attached CSV.</i>");
        }
        return new TelegramReport(text.toString(), complete);
    }

    /**
     * Adds rendered rows while they fit in {@link #MAX_ROWS} and {@link #MAX_BODY_LENGTH}.
     */
    private int appendWithinBudget(List<String> target, List<String> rendered, String separator) {
        int length = target.stream().mapToInt(line -> line.length() + separator.length()).sum();
        int shown = 0;
        for (String item : rendered) {
            length += item.length() + separator.length();
            if (shown == MAX_ROWS || length > MAX_BODY_LENGTH) {
                break;
            }
            target.add(item);
            shown++;
        }
        return shown;
    }

    private String listBlock(int index, List<String> columns, Map<String, String> row) {
        StringBuilder block = new StringBuilder("<b>#").append(index).append("</b>");
        for (String column : columns) {
            block.append('\n').append(escape(column)).append(": <code>")
                    .append(escape(cut(value(row, column), MAX_LIST_VALUE))).append("</code>");
        }
        return block.toString();
    }

    /**
     * Numeric columns, header included, are right-aligned so the amounts line up.
     */
    private String tableLine(List<String> cells, List<Integer> widths, List<Boolean> numeric) {
        List<String> parts = new ArrayList<>();
        for (int i = 0; i < cells.size(); i++) {
            String cell = cut(cells.get(i), MAX_TABLE_CELL);
            String padding = " ".repeat(widths.get(i) - cell.length());
            parts.add(numeric.get(i) ? padding + cell : cell + padding);
        }
        return String.join("  ", parts).stripTrailing();
    }

    private boolean isNumeric(String column, List<Map<String, String>> rows) {
        List<String> values = rows.stream().map(row -> value(row, column)).filter(value -> !value.isEmpty()).toList();
        return !values.isEmpty() && values.stream().allMatch(value -> NUMBER.matcher(value).matches());
    }

    private List<Integer> tableWidths(List<String> columns, List<Map<String, String>> rows) {
        List<Integer> widths = new ArrayList<>();
        for (String column : columns) {
            int width = cut(column, MAX_TABLE_CELL).length();
            for (Map<String, String> row : rows) {
                width = Math.max(width, cut(value(row, column), MAX_TABLE_CELL).length());
            }
            widths.add(width);
        }
        return widths;
    }

    private int tableWidth(List<Integer> widths) {
        return widths.stream().mapToInt(Integer::intValue).sum() + 2 * (widths.size() - 1);
    }

    private List<String> columns(List<Map<String, String>> rows) {
        LinkedHashSet<String> columns = new LinkedHashSet<>();
        rows.forEach(row -> columns.addAll(row.keySet()));
        return List.copyOf(columns);
    }

    private List<String> values(List<String> columns, Map<String, String> row) {
        return columns.stream().map(column -> value(row, column)).toList();
    }

    private String value(Map<String, String> row, String column) {
        return Objects.toString(row.get(column), "");
    }

    private String cut(String value, int max) {
        return value.length() <= max ? value : value.substring(0, max - 1) + "…";
    }

    static String escape(String value) {
        return value == null ? "" : value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    /**
     * @param text     HTML message text
     * @param complete whether every row is in the text; otherwise the CSV should be attached
     */
    public record TelegramReport(String text, boolean complete) {
    }
}
