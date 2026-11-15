import { assert } from '../assert';

type FormatterFunction = (sql: string) => string;

const SQL_CODE_POINTS_MAX = 100_003;
const SQL_DIALECT = 'postgresql';

let formatter_promise: Promise<FormatterFunction> | null = null;
let formatter_cached: FormatterFunction | null = null;

function create_formatter(module: typeof import('sql-formatter')): FormatterFunction {
    assert(module.supportedDialects.includes(SQL_DIALECT), 'the formatter lacks the dialect');

    function formatter(sql: string): string {
        assert(sql.length <= SQL_CODE_POINTS_MAX * 2, 'the sql overruns what the server captures');

        return module.format(sql, {
            language: SQL_DIALECT,
            keywordCase: 'upper',
            tabWidth: 4,
        });
    }

    return formatter;
}

export function sql_formatter_preload(): Promise<FormatterFunction> {
    if (formatter_promise) return formatter_promise;

    formatter_promise = import('sql-formatter').then(function(module) {
        assert(module.supportedDialects.includes(SQL_DIALECT), 'the formatter lacks the dialect');

        formatter_cached = create_formatter(module);

        return formatter_cached;
    }).catch(function(error: unknown) {
        formatter_promise = null;

        throw error;
    });

    return formatter_promise;
}

export function sql_formatter_get(): FormatterFunction | null {
    return formatter_cached;
}
