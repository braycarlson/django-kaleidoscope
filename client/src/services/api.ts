import { assert } from '../assert';

const SCRIPT_PATH = '__kaleidoscope__/static/kaleidoscope.js';
const TOOLBAR_PATH = '__kaleidoscope__/';

export const TOOLBAR_SCRIPT_SELECTOR = 'script[src$="/' + SCRIPT_PATH + '"]';

const fetch_native = window.fetch.bind(window);
const toolbar_url_prefix = toolbar_url_prefix_read(document);

export function json_fetch<T = unknown>(url: string): Promise<T> {
    assert(url.endsWith('/'), 'the toolbar url does not end in a slash');

    if (!url.startsWith(toolbar_url_prefix)) {
        throw new RangeError('a toolbar url must start with ' + toolbar_url_prefix + ': ' + url);
    }

    return fetch_native(url).then(function(response) {
        assert(response.status >= 200, 'the response status is below 200');

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return response.json();
    });
}

export function toolbar_url(path: string): string {
    assert(!path.startsWith('/'), 'the toolbar path starts with a slash');

    return toolbar_url_prefix + path;
}

export function toolbar_url_prefix_read(root: Document): string {
    assert(
        root.querySelectorAll(TOOLBAR_SCRIPT_SELECTOR).length <= 1,
        'the page loads the toolbar script more than once',
    );

    const script = root.querySelector<HTMLScriptElement>(TOOLBAR_SCRIPT_SELECTOR);

    if (script === null) return '/' + TOOLBAR_PATH;

    const path = new URL(script.src).pathname;

    if (!path.endsWith('/' + SCRIPT_PATH)) {
        throw new Error('the toolbar script lives at ' + path + ', not below ' + SCRIPT_PATH);
    }

    return path.slice(0, path.length - SCRIPT_PATH.length) + TOOLBAR_PATH;
}

export { fetch_native };
