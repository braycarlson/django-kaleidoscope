import { assert } from './assert';
import './main.css';

const TOOLBAR_LOAD_DELAY_MS = 100;

async function toolbar_load(): Promise<void> {
    const toolbar = await import('./toolbar');

    toolbar.toolbar_mount();
}

function toolbar_schedule(): void {
    assert(document.readyState === 'complete', 'the page has not finished loading');

    setTimeout(function() {
        void toolbar_load();
    }, TOOLBAR_LOAD_DELAY_MS);
}

if (document.readyState === 'complete') {
    toolbar_schedule();
} else {
    window.addEventListener('load', toolbar_schedule, { once: true });
}
