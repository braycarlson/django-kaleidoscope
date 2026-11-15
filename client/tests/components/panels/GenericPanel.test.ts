import { assert, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import GenericPanel from '../../../src/components/panels/GenericPanel.vue';

const DATA = Object.freeze({
    count: 3,
    headers: { accept: 'text/html', names: ['Accept', 'Host'] },
    missing: null,
    path: '/books/',
});

function fields_shown(wrapper: VueWrapper): Record<string, string> {
    assert(wrapper.exists(), 'the wrapper is unmounted');

    const shown: Record<string, string> = {};

    for (const row of wrapper.findAll('tbody tr')) {
        const cells = row.findAll('td');

        shown[cells[0]?.text() ?? ''] = cells[1]?.text() ?? '';
    }

    return shown;
}

describe('GenericPanel', function() {
    it('shows each field with a value that reads back as the data', function() {
        const wrapper = mount(GenericPanel, { props: { data: DATA } }) as VueWrapper;
        const shown = fields_shown(wrapper);

        expect(Object.keys(shown)).toEqual(Object.keys(DATA));
        expect(shown['path']).toBe(DATA.path);
        expect(JSON.parse(shown['count'] ?? '')).toBe(DATA.count);
        expect(JSON.parse(shown['headers'] ?? '')).toEqual(DATA.headers);
        expect(JSON.parse(shown['missing'] ?? '')).toBeNull();
    });

    it('says so when the panel recorded nothing', function() {
        const wrapper = mount(GenericPanel, { props: { data: {} } }) as VueWrapper;

        expect(wrapper.text()).toContain('No data recorded');
        expect(wrapper.find('tbody').exists()).toBe(false);
    });
});
