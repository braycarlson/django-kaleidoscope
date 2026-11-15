import { assert } from '../assert';
import { toolbar_url } from '../services/api';

const TOOLBAR_PREFIX = toolbar_url('');

type FetchForward = (input: unknown, init?: unknown) => Promise<unknown>;
type RequestTracked = XMLHttpRequest & { _ks_url?: string };

function url_of(input: unknown): string {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.href;
    if (input instanceof Request) return input.url;
    return String(input);
}

function url_is_toolbar(url: string): boolean {
    assert(typeof url === 'string', 'the url is not a string');

    try {
        return new URL(url, window.location.href).pathname.startsWith(TOOLBAR_PREFIX);
    } catch {
        return url.startsWith(TOOLBAR_PREFIX);
    }
}

export function use_interceptors(on_activity: () => void): () => void {
    const open_original = XMLHttpRequest.prototype.open;
    const send_original = XMLHttpRequest.prototype.send;
    const fetch_original = window.fetch;

    function activity_report() {
        on_activity();
    }

    function open_tracked(this: RequestTracked, ...args: unknown[]) {
        assert(args.length >= 2, 'the open call lacks a method and a URL');

        this._ks_url = String(args[1]);

        (open_original as (...args: unknown[]) => void).apply(this, args);
    }

    function send_tracked(this: RequestTracked, ...args: Parameters<XMLHttpRequest['send']>) {
        const ks_url = this._ks_url;

        if (ks_url !== undefined) {
            if (!url_is_toolbar(ks_url)) {
                this.addEventListener('loadend', activity_report, { once: true });
            }
        }

        send_original.call(this, ...args);
    }

    function fetch_tracked(input: unknown, init?: unknown) {
        const pending = (fetch_original as FetchForward).call(window, input, init);

        assert(typeof pending.then === 'function', 'the fetch returned no promise');

        if (url_is_toolbar(url_of(input))) {
            return pending;
        }

        return pending.then(function(response: unknown) {
            on_activity();

            return response;
        });
    }

    XMLHttpRequest.prototype.open = open_tracked;
    XMLHttpRequest.prototype.send = send_tracked;
    window.fetch = fetch_tracked as typeof fetch;

    return function cleanup() {
        XMLHttpRequest.prototype.open = open_original;
        XMLHttpRequest.prototype.send = send_original;
        window.fetch = fetch_original;
    };
}
