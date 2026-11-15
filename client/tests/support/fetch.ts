import { assert } from 'vitest';

export interface PendingRequest {
    url: string;
    resolve: (status: number, body: unknown) => void;
    fail: (message: string) => void;
}

export interface FetchFake {
    calls: string[];
    pending: PendingRequest[];
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
    resolve_all: (answer: (url: string) => [number, unknown]) => number;
    take: (url_part: string) => PendingRequest;
}

const PENDING_MAX = 10_000;

function url_of(input: RequestInfo | URL): string {
    assert(input !== '', 'the request names no URL');

    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.href;
    return input.url;
}

export function json_response(status: number, body: unknown): Response {
    assert(status >= 200, 'the status is below 200');
    assert(body !== undefined, 'the body is undefined');

    const text = typeof body === 'string' ? body : JSON.stringify(body);

    return new Response(text, {
        headers: { 'Content-Type': 'application/json' },
        status: status,
        statusText: status === 200 ? 'OK' : 'Error',
    });
}

function request_create(
    url: string,
    resolve: (response: Response) => void,
    reject: (error: Error) => void,
): PendingRequest {
    assert(url.length > 0, 'the request names no URL');

    function request_resolve(status: number, body: unknown) {
        assert(status >= 200, 'the status is below 200');
        assert(body !== undefined, 'the body is undefined');

        resolve(json_response(status, body));
    }

    function request_fail(message: string) {
        assert(message.length > 0, 'the failure message is empty');

        reject(new TypeError(message));
    }

    const request: PendingRequest = { url, resolve: request_resolve, fail: request_fail };

    return request;
}

function request_url(request: PendingRequest): string {
    assert(request.url.length > 0, 'the pending request names no URL');

    return request.url;
}

export function fetch_fake_create(): FetchFake {
    const calls: string[] = [];
    const pending: PendingRequest[] = [];

    function fetch(input: RequestInfo | URL, _init?: RequestInit): Promise<Response> {
        assert(input !== '', 'the request names no URL');
        assert(_init === undefined, 'the request carries options the fake fetch ignores');

        const url = url_of(input);

        calls.push(url);

        if (pending.length >= PENDING_MAX) {
            throw new Error('the fake fetch holds too many pending requests');
        }

        return new Promise(function(
            resolve: (response: Response) => void,
            reject: (error: Error) => void,
        ) {
            pending.push(request_create(url, resolve, reject));
        });
    }

    function take(url_part: string): PendingRequest {
        assert(url_part.length > 0, 'the URL part is empty');

        const index = pending.findIndex(function(request) {
            assert(request.url.length > 0, 'the pending request names no URL');

            return request.url.includes(url_part);
        });

        if (index === -1) {
            const urls = pending.map(request_url).join(', ');
            throw new Error('no pending request matches ' + url_part + ' among ' + urls);
        }

        const [request] = pending.splice(index, 1);

        if (request === undefined) {
            throw new Error('the pending request vanished while being taken');
        }

        return request;
    }

    function resolve_all(answer: (url: string) => [number, unknown]): number {
        let count = 0;

        while (count < PENDING_MAX) {
            const request = pending.shift();

            if (request === undefined) break;

            const [status, body] = answer(request.url);

            request.resolve(status, body);
            count += 1;
        }

        return count;
    }

    return { calls, pending, fetch, resolve_all, take };
}

export async function settled(): Promise<void> {
    for (let index = 0; index < 10; index++) {
        await new Promise(function(resolve: (value: unknown) => void) { setTimeout(resolve, 0); });
    }
}
