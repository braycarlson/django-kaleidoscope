import { afterEach, assert, describe, expect, it, vi } from 'vitest';

async function main_load(mount: () => void): Promise<void> {
    assert(vi.getTimerCount() === 0, 'a timer is pending before the loader starts');

    vi.resetModules();
    vi.doMock('../src/toolbar', function() {
        return { toolbar_mount: mount };
    });

    await import('../src/main');
}

afterEach(function() {
    vi.doUnmock('../src/toolbar');
    vi.useRealTimers();

    const restored = Reflect.deleteProperty(document, 'readyState');

    assert(restored, 'the ready state was not restored');
});

describe('main', function() {
    it('mounts the toolbar once, from a timer that starts when the page loads', async function() {
        const mount = vi.fn();

        vi.useFakeTimers({ toFake: ['setTimeout'] });
        Object.defineProperty(document, 'readyState', { configurable: true, value: 'interactive' });
        await main_load(mount);
        vi.advanceTimersByTime(60_000);
        await vi.dynamicImportSettled();

        expect(vi.getTimerCount()).toBe(0);
        expect(mount).not.toHaveBeenCalled();

        Object.defineProperty(document, 'readyState', { configurable: true, value: 'complete' });
        window.dispatchEvent(new Event('load'));
        await vi.dynamicImportSettled();

        expect(vi.getTimerCount()).toBe(1);
        expect(mount).not.toHaveBeenCalled();

        vi.runOnlyPendingTimers();
        window.dispatchEvent(new Event('load'));
        await vi.dynamicImportSettled();

        expect(vi.getTimerCount()).toBe(0);
        expect(mount).toHaveBeenCalledTimes(1);
    });

    it('mounts the toolbar from a timer on a page that has already loaded', async function() {
        const mount = vi.fn();

        vi.useFakeTimers({ toFake: ['setTimeout'] });
        Object.defineProperty(document, 'readyState', { configurable: true, value: 'complete' });
        await main_load(mount);
        await vi.dynamicImportSettled();

        expect(vi.getTimerCount()).toBe(1);
        expect(mount).not.toHaveBeenCalled();

        vi.runOnlyPendingTimers();
        await vi.dynamicImportSettled();

        expect(mount).toHaveBeenCalledTimes(1);
    });
});
