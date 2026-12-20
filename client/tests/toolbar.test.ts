import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { fetch_fake_create } from './support/fetch';

async function toolbar_load(): Promise<void> {
    const fake = fetch_fake_create();

    vi.stubGlobal('fetch', fake.fetch);
    vi.resetModules();

    const toolbar = await import('../src/toolbar');

    toolbar.toolbar_mount();
}

afterEach(function() {
    document.body.innerHTML = '';
    localStorage.clear();
});

describe('toolbar', function() {
    it('refuses to start without its mount point', async function() {
        await expect(toolbar_load()).rejects.toThrow('#ks-app not found');
    });

    it('mounts the toolbar into an open shadow root once its stylesheet settles', async function() {
        const host = document.createElement('div');

        host.id = 'ks-app';
        document.body.appendChild(host);

        await toolbar_load();

        const shadow = host.shadowRoot;
        const link = shadow?.querySelector('link');

        expect(link?.getAttribute('href')).toBe('/__kaleidoscope__/static/kaleidoscope.css');
        expect(shadow?.querySelector('[data-ks="tab"]')).toBeNull();

        link?.dispatchEvent(new Event('load'));
        link?.dispatchEvent(new Event('error'));
        await flushPromises();

        expect(shadow?.querySelectorAll('[data-ks="tab"]')).toHaveLength(1);
    });

    it('refuses to mount a second toolbar on its host', async function() {
        const host = document.createElement('div');

        host.id = 'ks-app';
        document.body.appendChild(host);

        await toolbar_load();

        const toolbar = await import('../src/toolbar');

        expect(toolbar.toolbar_mount).toThrow('the toolbar is already mounted on #ks-app');
    });
});

describe('toolbar preferences', function() {
    it('reopens the strip saved under the launch the server stamped on its host', async function() {
        const host = document.createElement('div');
        const preferences = JSON.stringify({ launch: 'launch-1', state: 'strip' });

        host.id = 'ks-app';
        host.dataset['launch'] = 'launch-1';
        document.body.appendChild(host);
        localStorage.setItem('kaleidoscope_preferences', preferences);

        await toolbar_load();

        const shadow = host.shadowRoot;

        shadow?.querySelector('link')?.dispatchEvent(new Event('load'));
        await flushPromises();

        expect(shadow?.querySelector('[data-ks="strip"]')).not.toBeNull();
        expect(shadow?.querySelector('[data-ks="tab"]')).toBeNull();
    });

    it('reopens a saved panel that the server named but no view was built for', async function() {
        const host = document.createElement('div');
        const saved = { active_panel: 'headers', launch: 'launch-1', state: 'panel' };
        const preferences = JSON.stringify(saved);

        host.id = 'ks-app';
        host.dataset['launch'] = 'launch-1';
        host.dataset['panels'] = JSON.stringify(['timer', 'headers']);
        document.body.appendChild(host);
        localStorage.setItem('kaleidoscope_preferences', preferences);

        await toolbar_load();

        const shadow = host.shadowRoot;

        shadow?.querySelector('link')?.dispatchEvent(new Event('load'));
        await flushPromises();

        expect(shadow?.querySelector('[data-ks="panel"]')).not.toBeNull();
        expect(shadow?.querySelector('[data-ks="tab"]')).toBeNull();
    });
});

describe('toolbar stylesheet', function() {
    it('loads its stylesheet from below the script name of the page', async function() {
        const host = document.createElement('div');
        const script = document.createElement('script');

        host.id = 'ks-app';
        script.src = '/app/__kaleidoscope__/static/kaleidoscope.js';
        document.body.append(host, script);

        await toolbar_load();

        const link = host.shadowRoot?.querySelector('link');

        expect(link?.getAttribute('href')).toBe('/app/__kaleidoscope__/static/kaleidoscope.css');
    });

    it('gives its stylesheet the nonce of the script that loaded it', async function() {
        const host = document.createElement('div');
        const script = document.createElement('script');

        host.id = 'ks-app';
        script.src = '/__kaleidoscope__/static/kaleidoscope.js';
        script.nonce = 'n0nce-value';
        document.body.append(host, script);

        await toolbar_load();

        const link = host.shadowRoot?.querySelector('link');

        expect(link?.nonce).toBe('n0nce-value');
    });
});
