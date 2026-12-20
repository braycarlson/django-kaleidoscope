import { createApp } from 'vue';
import App from './App.vue';
import { assert } from './assert';
import { panel_ids_read } from './composables/use_panels';
import { TOOLBAR_SCRIPT_SELECTOR, toolbar_url } from './services/api';

export function toolbar_mount(): void {
    const host = document.getElementById('ks-app');

    if (!host) {
        throw new Error('Kaleidoscope mount point #ks-app not found');
    }

    assert(host.shadowRoot === null, 'the toolbar is already mounted on #ks-app');

    const launch = host.dataset['launch'] ?? '';
    const panels = panel_ids_read(host.dataset['panels'] ?? '[]');
    const script = document.querySelector<HTMLScriptElement>(TOOLBAR_SCRIPT_SELECTOR);
    const shadow = host.attachShadow({ mode: 'open' });
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = toolbar_url('static/kaleidoscope.css');
    link.nonce = script?.nonce ?? '';

    const root = document.createElement('div');

    function app_mount() {
        if (root.parentNode !== null) return;

        shadow.appendChild(root);
        createApp(App, { launch: launch, panels: panels }).mount(root);
    }

    link.addEventListener('load', app_mount);
    link.addEventListener('error', app_mount);

    shadow.appendChild(link);
}
