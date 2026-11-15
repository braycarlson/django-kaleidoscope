import { assert } from '../assert';

const STORAGE_KEY_LENGTH_MAX = 64;
export const STORAGE_VALUE_LENGTH_MAX = 5_242_880;

export function storage_read(key: string): string | null {
    assert(key.length <= STORAGE_KEY_LENGTH_MAX, 'the storage key is too long');

    if (key === '') throw new RangeError('a storage key must not be empty');

    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

export function storage_write(key: string, value: string): boolean {
    assert(key.length <= STORAGE_KEY_LENGTH_MAX, 'the storage key is too long');
    assert(value.length <= STORAGE_VALUE_LENGTH_MAX, 'the storage value overruns the quota');

    if (key === '') throw new RangeError('a storage key must not be empty');

    try {
        localStorage.setItem(key, value);
    } catch {
        return false;
    }

    return true;
}
