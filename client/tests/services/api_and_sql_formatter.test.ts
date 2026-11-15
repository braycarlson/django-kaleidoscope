import { afterEach, assert, describe, expect, it, vi } from 'vitest';
import { fetch_fake_create } from '../support/fetch';

const SCRIPT_NAMES = Object.freeze(['', '/app', '/a/b', '/my%20app', '/caf%C3%A9']);
const SQL_FORMATTED = 'SELECT\n    id\nFROM\n    book\nWHERE\n    id = 1';

async function api_load() {
    const fake = fetch_fake_create();

    vi.stubGlobal('fetch', fake.fetch);
    vi.resetModules();

    const module = await import('../../src/services/api');

    return { ...module, fake };
}

function script_add(script_name: string): HTMLScriptElement {
    assert(!script_name.endsWith('/'), 'the script name ends with a slash');

    const script = document.createElement('script');

    script.src = script_name + '/__kaleidoscope__/static/kaleidoscope.js';
    document.body.appendChild(script);

    return script;
}

async function formatter_load() {
    vi.resetModules();

    return import('../../src/services/sql_formatter');
}

describe('json_fetch', function() {
    it('resolves the parsed body of a successful response', async function() {
        const { fake, json_fetch } = await api_load();
        const pending = json_fetch('/__kaleidoscope__/panels/');

        fake.take('/panels/').resolve(200, { panels: [] });

        await expect(pending).resolves.toEqual({ panels: [] });
    });

    it('rejects with the status of a failed response', async function() {
        const { fake, json_fetch } = await api_load();
        const pending = json_fetch('/__kaleidoscope__/panels/x/data/');

        fake.take('/data/').resolve(404, { error: 'missing' });

        await expect(pending).rejects.toThrow('HTTP 404: Error');
    });

    it('refuses an address outside the toolbar before fetching it', async function() {
        const { fake, json_fetch } = await api_load();

        expect(function() { return json_fetch('/api/books/'); }).toThrow(RangeError);
        expect(fake.calls).toEqual([]);
    });

    it('keeps the fetch it captured when the page later replaces fetch', async function() {
        const { fake, fetch_native } = await api_load();

        vi.stubGlobal('fetch', function() {
            throw new Error('the page replaced fetch');
        });

        const pending = fetch_native('/__kaleidoscope__/static/kaleidoscope.css');

        fake.take('kaleidoscope.css').resolve(200, '');

        await expect(pending).resolves.toBeInstanceOf(Response);
    });
});

describe('toolbar_url', function() {
    afterEach(function() {
        document.body.innerHTML = '';
    });

    it('builds the address of the toolbar script from the script that loaded it', async function() {
        const { toolbar_url_prefix_read } = await api_load();

        for (const script_name of SCRIPT_NAMES) {
            const script = script_add(script_name);
            const prefix = toolbar_url_prefix_read(document);

            expect(prefix + 'static/kaleidoscope.js').toBe(new URL(script.src).pathname);

            script.remove();
        }
    });

    it('falls back to the root of the site without a toolbar script', async function() {
        const { toolbar_url, toolbar_url_prefix_read } = await api_load();

        expect(toolbar_url_prefix_read(document)).toBe('/__kaleidoscope__/');
        expect(toolbar_url('panels/')).toBe('/__kaleidoscope__/panels/');
    });

    it('fetches below the script name and refuses the root of the site', async function() {
        script_add('/app');

        const { fake, json_fetch, toolbar_url } = await api_load();
        const pending = json_fetch(toolbar_url('panels/'));

        fake.take('/app/__kaleidoscope__/panels/').resolve(200, { panels: [] });

        await expect(pending).resolves.toEqual({ panels: [] });
        expect(function() { return json_fetch('/__kaleidoscope__/panels/'); }).toThrow(RangeError);
    });
});

describe('sql_formatter', function() {
    it('answers nothing until preloaded and then formats', async function() {
        const { sql_formatter_get, sql_formatter_preload } = await formatter_load();

        expect(sql_formatter_get()).toBeNull();

        const formatter = await sql_formatter_preload();

        expect(sql_formatter_get()).toBe(formatter);
        expect(formatter('select id from book where id = 1')).toBe(SQL_FORMATTED);
    });

    it('shares one preload between callers', async function() {
        const { sql_formatter_preload } = await formatter_load();

        expect(sql_formatter_preload()).toBe(sql_formatter_preload());
    });
});

describe('sql_formatter failures', function() {
    it('lets a failed preload be retried', async function() {
        vi.resetModules();
        vi.doMock('sql-formatter', function() {
            throw new Error('the formatter chunk failed to load');
        });

        const module = await import('../../src/services/sql_formatter');
        const first = module.sql_formatter_preload();

        await expect(first).rejects.toThrow();
        expect(module.sql_formatter_get()).toBeNull();

        const second = module.sql_formatter_preload();

        expect(second).not.toBe(first);
        await expect(second).rejects.toThrow();

        vi.doUnmock('sql-formatter');
    });
});
