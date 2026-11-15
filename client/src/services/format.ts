import { assert } from '../assert';
import type { CopyFormat, CopyValue } from '../types';

const COPY_FORMATS: readonly string[] = Object.freeze(['json', 'table', 'text']);

const COPY_VALUE_TYPES: readonly string[] = Object.freeze([
    'boolean',
    'number',
    'object',
    'string',
    'undefined',
]);

const JSON_INDENT_MAX = 10;

export function text_resolve(value: CopyValue | null | undefined, format?: CopyFormat): string {
    assert(COPY_VALUE_TYPES.includes(typeof value), 'the copy value has no JSON form');
    assert(format === undefined || COPY_FORMATS.includes(format), 'the copy format is unknown');

    if (typeof value === 'string') return value;
    if (value === null) return '';
    if (value === undefined) return '';

    const data = value as Record<string, unknown> | unknown[];

    if (format === 'table') return table_format(data);
    if (format === 'json') return JSON.stringify(data, null, 2);
    return plain_text_format(data);
}

function is_file_path(key: string): boolean {
    assert(typeof key === 'string', 'the key is not a string');

    return /^[A-Za-z]:[\\/]/.test(key)
        || key.startsWith('/')
        || /\.(py|js|ts|vue|html|css|json|yaml|yml|toml|cfg|ini|txt|md|rst|sh|sql)$/i.test(key);
}

function is_multiline(value: unknown): value is string {
    return typeof value === 'string' && value.includes('\n');
}

export function value_format(value: unknown, indent = 0): string {
    assert(typeof indent === 'number', 'the indent is not a number');

    if (!Number.isInteger(indent)) throw new RangeError('an indent must be an integer: ' + indent);
    if (indent < 0) throw new RangeError('an indent must not be negative: ' + indent);

    if (indent > JSON_INDENT_MAX) {
        throw new RangeError('an indent must be at most ' + JSON_INDENT_MAX + ': ' + indent);
    }

    if (value === null) return 'None';
    if (value === undefined) return 'None';
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (typeof value === 'object') return JSON.stringify(value, null, indent || undefined);
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return typeof value;
}

function plain_text_format(value: Record<string, unknown> | unknown[]): string {
    assert(typeof value !== 'string', 'the value is already text');

    if (Array.isArray(value)) {
        return value.map(function(item: unknown) {
            if (object_is(item)) {
                const text = Object.entries(item)
                    .map(function(pair) {
                        assert(Object.hasOwn(item, pair[0]), 'the item lacks the key of the pair');

                        const line = pair[0] + ': ' + value_format(pair[1]);

                        assert(line.startsWith(pair[0]), 'the line does not open with its key');

                        return line;
                    })
                    .join(', ');

                assert(text.length >= Object.keys(item).length, 'the text is too short');

                return text;
            }

            return value_format(item);
        }).join('\n');
    }

    const lines: string[] = [];

    for (const key of Object.keys(value)) {
        const val = value[key];

        if (is_file_path(key)) {
            lines.push(key);
            continue;
        }

        if (is_multiline(val)) {
            lines.push(key + ':');
            lines.push(val);
            lines.push('');
            continue;
        }

        lines.push(key + ': ' + value_format(val));
    }

    return lines.join('\n');
}

function object_is(value: unknown): value is Record<string, unknown> {
    if (value === null) return false;
    return typeof value === 'object';
}

function row_of(item: unknown): Record<string, unknown> {
    if (object_is(item)) return item;
    return {};
}

function cell_format(value: unknown): string {
    if (value === null) return '';
    if (value === undefined) return '';
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (typeof value === 'object') return JSON.stringify(value);
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return typeof value;
}

function table_line(cells: readonly string[], widths: readonly number[]): string {
    assert(cells.length === widths.length, 'the cells differ in count from the widths');
    assert(widths.length > 0, 'the widths are empty');

    return cells.map(function(cell, index) {
        assert(index < widths.length, 'the cell index overruns the widths');

        const width = widths[index] ?? 0;

        assert(cell.length <= width, 'the cell is wider than its column');

        return cell.padEnd(width);
    }).join('  ');
}

export function table_format(value: Record<string, unknown> | unknown[]): string {
    assert(typeof value !== 'string', 'the value is already text');

    const items: unknown[] = Array.isArray(value) ? value : [value];

    if (items.length === 0) return '';

    const columns: string[] = [];
    const column_set = new Set<string>();

    for (const item of items) {
        if (!object_is(item)) continue;

        for (const key of Object.keys(item)) {
            if (column_set.has(key)) continue;

            column_set.add(key);
            columns.push(key);
        }
    }

    if (columns.length === 0) return plain_text_format(value);

    const widths: number[] = columns.map(function(column) {
        assert(column_set.has(column), 'the column is not in the column set');

        return column.length;
    });

    const formatted_rows: string[][] = items.map(function(item: unknown) {
        const row = row_of(item);

        return columns.map(function(column, column_index) {
            assert(column_set.has(column), 'the column is not in the column set');
            assert(column_index < widths.length, 'the column index overruns the widths');

            const text = cell_format(row[column]);

            if (text.length > (widths[column_index] ?? 0)) {
                widths[column_index] = text.length;
            }

            return text;
        });
    });

    const header = table_line(columns, widths);

    const separator = widths.map(function(width) {
        assert(width >= 0, 'the column width is negative');

        return '-'.repeat(width);
    }).join('  ');

    if (header.length !== separator.length) {
        const mismatch = header.length + ' != ' + separator.length;
        throw new Error('a table header must match the width of its separator: ' + mismatch);
    }

    const body = formatted_rows.map(function(row) {
        assert(row.length === columns.length, 'the row has the wrong cell count');

        return table_line(row, widths);
    }).join('\n');

    return header + '\n' + separator + '\n' + body;
}
