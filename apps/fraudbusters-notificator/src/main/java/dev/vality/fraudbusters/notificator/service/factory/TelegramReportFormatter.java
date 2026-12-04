package dev.vality.fraudbusters.notificator.service.factory;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

@Component
public class TelegramReportFormatter {

    static final int MAX_ROWS = 10;
    static final int MAX_PREVIEW_LENGTH = 3000;
    static final int MAX_TABLE_WIDTH = 40;
    static final int MAX_TABLE_CELL = 24;
    static final int MAX_LIST_VALUE = 64;

    private static final String SKELETON_PLACEHOLDER = "<>";
    private static final String TABLE_RULE = "─";
    private static final String EMPTY_VALUE = "—";
    private static final Pattern NUMBER = Pattern.compile("-?\\d+(\\.\\d+)?");

    public TelegramReport format(String subject, String description, List<Map<String, String>> rows) {
        List<Map<String, String>> result = rows == null ? List.of() : rows;
        StringBuilder text = new StringBuilder("<b>").append(escape(subject)).append("</b>");
        String about = description == null ? "" : description.replace(SKELETON_PLACEHOLDER, "").strip();
        if (!about.isEmpty()) {
            text.append('\n').append(escape(about));
        }
        if (result.isEmpty()) {
            return new TelegramReport(text.append("\nNo matching rows.").toString(), true);
        }
        if (result.size() > 1) {
            text.append("\n<i>").append(result.size()).append(" rows</i>");
        }
        text.append("\n\n");
        int bodyBudget = MAX_PREVIEW_LENGTH - text.length();

        List<String> columns = columns(result);
        List<Integer> widths = tableWidths(columns, result);
        String body;
        int shown;
        if (result.size() > 1 && tableWidth(widths) <= MAX_TABLE_WIDTH) {
            List<Boolean> numeric = columns.stream().map(column -> isNumeric(column, result)).toList();
            final String bottom = tableRule(widths, "└", "┴", "┘");
            List<String> lines = new ArrayList<>();
            lines.add(tableRule(widths, "┌", "┬", "┐"));
            lines.add(tableLine(columns, widths, numeric));
            lines.add(tableRule(widths, "├", "┼", "┤"));
            shown = appendWithinBudget(lines, result.stream()
                    .map(row -> tableLine(values(columns, row), widths, numeric))
                    .toList(), "\n", bodyBudget - bottom.length() - 1);
            lines.add(bottom);
            body = "<pre>" + escape(String.join("\n", lines)) + "</pre>";
        } else {
            List<String> cards = new ArrayList<>();
            shown = appendWithinBudget(cards, result.stream().map(row -> card(columns, row)).toList(), "\n",
                    bodyBudget);
            body = String.join("\n", cards);
        }
        text.append(body);
        boolean complete = shown == result.size();
        if (!complete) {
            text.append("\n\n<i>Showing ").append(shown).append(" of ").append(result.size())
                    .append(" rows. The full result is in the attached CSV.</i>");
        }
        return new TelegramReport(text.toString(), complete);
    }

    private int appendWithinBudget(List<String> target, List<String> rendered, String separator, int budget) {
        int length = target.stream().mapToInt(line -> line.length() + separator.length()).sum();
        int shown = 0;
        for (String item : rendered) {
            length += item.length() + separator.length();
            if (shown == MAX_ROWS || length > budget) {
                break;
            }
            target.add(item);
            shown++;
        }
        return shown;
    }

    private String card(List<String> columns, Map<String, String> row) {
        List<String> lines = new ArrayList<>();
        for (String column : columns) {
            String value = value(row, column);
            String shown = value.isEmpty() ? EMPTY_VALUE : cut(value, MAX_LIST_VALUE);
            lines.add(escape(column) + ": <b>" + escape(shown) + "</b>");
        }
        return "<blockquote>" + String.join("\n", lines) + "</blockquote>";
    }

    private String tableLine(List<String> cells, List<Integer> widths, List<Boolean> numeric) {
        List<String> parts = new ArrayList<>();
        for (int i = 0; i < cells.size(); i++) {
            String cell = cut(cells.get(i), MAX_TABLE_CELL);
            String padding = " ".repeat(widths.get(i) - cell.length());
            parts.add(numeric.get(i) ? padding + cell : cell + padding);
        }
        return "│ " + String.join(" │ ", parts) + " │";
    }

    private String tableRule(List<Integer> widths, String left, String middle, String right) {
        List<String> segments = widths.stream().map(width -> TABLE_RULE.repeat(width + 2)).toList();
        return left + String.join(middle, segments) + right;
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
        return widths.stream().mapToInt(Integer::intValue).sum() + 3 * widths.size() + 1;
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

    public record TelegramReport(String text, boolean complete) {
    }
}
