import { describe, expect, it } from 'vitest';
import { AssertionError, assert } from '../src/assert';

const MESSAGE_MISSING = 'an assertion carries no message';

describe('assert', function() {
    it('returns when its condition holds', function() {
        const rows = ['alpha', 'beta'];

        expect(function() { assert(rows.length > 0, 'the rows are empty'); }).not.toThrow();
    });

    it('throws an AssertionError that carries its message when its condition fails', function() {
        const rows: string[] = [];

        function check(): void {
            assert(rows.length > 0, 'the rows are empty');
        }

        expect(check).toThrow(AssertionError);
        expect(check).toThrow('the rows are empty');
    });

    it('refuses an assertion that carries no message', function() {
        const rows = ['alpha', 'beta'];

        expect(function() { assert(rows.length > 0, ''); }).toThrow(MESSAGE_MISSING);
    });

    it('refuses an AssertionError that carries no message', function() {
        expect(function() { return new AssertionError(''); }).toThrow(MESSAGE_MISSING);
    });
});
