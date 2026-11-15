import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assert } from '../src/assert';

const SOURCE_DIRECTORY = join(__dirname, '..', 'src');
const SOURCE_EXTENSIONS = Object.freeze(['.ts', '.vue']);
const SOURCE_FILE_COUNT_MAX = 256;
const STYLESHEET = readFileSync(join(SOURCE_DIRECTORY, 'main.css'), 'utf8');
const THEMES = Object.freeze(['ks-dark', 'ks-light'] as const);

const COLOR_PALETTE_NAMES = Object.freeze([
    'red',
    'orange',
    'amber',
    'yellow',
    'lime',
    'green',
    'emerald',
    'teal',
    'cyan',
    'sky',
    'blue',
    'indigo',
    'violet',
    'purple',
    'fuchsia',
    'pink',
    'rose',
    'slate',
    'gray',
    'zinc',
    'neutral',
    'stone',
    'white',
    'black',
]);

const COLOR_UTILITY_NAMES = Object.freeze([
    'text',
    'bg',
    'border(?:-[trblxy])?',
    'ring',
    'outline',
    'fill',
    'stroke',
    'from',
    'to',
    'via',
    'divide',
    'placeholder',
    'decoration',
    'caret',
]);

const COLOR_PALETTE_DEFAULT = new RegExp(
    String.raw`(?<![\w-])(?:${[...COLOR_UTILITY_NAMES, 'shadow'].join('|')})` +
        String.raw`-(?:${COLOR_PALETTE_NAMES.join('|')})(?:-\d{2,3})?(?:\/[\d.]+)?(?![\w-])`,
    'g',
);

const COLOR_HEX = /\[#[0-9a-fA-F]{3,8}\]|'#[0-9a-fA-F]{3,8}'/g;

const COLOR_UTILITY_KS = new RegExp(
    String.raw`(?<![\w-])(?:${COLOR_UTILITY_NAMES.join('|')})-ks-([a-z]+(?:-[a-z]+)*)` +
        String.raw`(?:\/[\d.]+)?(?![\w-])`,
    'g',
);

const SHADOW_UTILITY_KS = /(?<![\w-])shadow-ks-([a-z]+(?:-[a-z]+)*)(?![\w-])/g;
const VARIABLE_KS = /var\(--ks-([a-z]+(?:-[a-z]+)*)\)/g;

function captures_of(pattern: RegExp, text: string): string[] {
    assert(pattern.global, 'the pattern must scan the whole text');

    return Array.from(text.matchAll(pattern), function(match) {
        assert(match[0].length > 0, 'the pattern matched an empty string');

        return match[1] ?? match[0];
    });
}

function sources_read(): Map<string, string> {
    const names = readdirSync(SOURCE_DIRECTORY, { recursive: true, encoding: 'utf8' });
    const sources = new Map<string, string>();

    assert(names.length <= SOURCE_FILE_COUNT_MAX, 'the source tree outgrew the scan bound');

    for (const name of names) {
        if (!SOURCE_EXTENSIONS.includes(extname(name))) continue;

        sources.set(name, readFileSync(join(SOURCE_DIRECTORY, name), 'utf8'));
    }

    assert(sources.size > 0, 'the scan found no components');

    return sources;
}

function theme_block(theme: string): string {
    assert(theme.startsWith('ks-'), 'the theme ' + theme + ' is outside the ks palette');

    const start = STYLESHEET.indexOf('.' + theme + ' {');
    const end = STYLESHEET.indexOf('\n}', start);

    assert(start >= 0, 'the stylesheet has no ' + theme + ' block');
    assert(end > start, 'the ' + theme + ' block never closes');

    return STYLESHEET.slice(start, end);
}

function variables_declared(block: string): Set<string> {
    assert(block.startsWith('.ks-'), 'the block does not open a ks theme');

    return new Set(captures_of(/--ks-([a-z]+(?:-[a-z]+)*):/g, block));
}

describe('theme classes', function() {
    const sources = sources_read();
    const colors = new Set(captures_of(/--color-ks-([a-z]+(?:-[a-z]+)*):/g, STYLESHEET));
    const shadows = new Set(captures_of(/--shadow-ks-([a-z]+(?:-[a-z]+)*):/g, STYLESHEET));

    it('recognizes the class shapes it polices', function() {
        const strays = 'text-red-400 hover:bg-white/5 border-t-blue-500 text-center bg-ks-text';
        const palette = 'hover:bg-ks-hover/50 border-t-ks-accent text-ks-accent-fill text-xs';

        expect(captures_of(COLOR_PALETTE_DEFAULT, strays)).toEqual([
            'text-red-400',
            'bg-white/5',
            'border-t-blue-500',
        ]);

        expect(captures_of(COLOR_UTILITY_KS, palette)).toEqual(['hover', 'accent', 'accent-fill']);

        expect(captures_of(COLOR_HEX, "text-[#d0d0e0] return '#4caf50'")).toEqual([
            '[#d0d0e0]',
            "'#4caf50'",
        ]);
    });

    it('colors each component from the ks palette alone', function() {
        const strays: string[] = [];

        for (const [name, text] of sources) {
            for (const match of captures_of(COLOR_PALETTE_DEFAULT, text)) {
                strays.push(name + ': ' + match);
            }

            for (const match of captures_of(COLOR_HEX, text)) {
                strays.push(name + ': ' + match);
            }
        }

        expect(strays).toEqual([]);
    });

    it('names only colors the theme declares', function() {
        const undeclared: string[] = [];
        let used = 0;

        for (const [name, text] of sources) {
            for (const color of captures_of(COLOR_UTILITY_KS, text)) {
                used += 1;

                if (!colors.has(color)) {
                    undeclared.push(name + ': ' + color);
                }
            }

            for (const shadow of captures_of(SHADOW_UTILITY_KS, text)) {
                if (!shadows.has(shadow)) {
                    undeclared.push(name + ': shadow ' + shadow);
                }
            }
        }

        expect(used).toBeGreaterThan(colors.size);
        expect(undeclared).toEqual([]);
    });
});

describe('theme variables', function() {
    const sources = sources_read();
    const colors = new Set(captures_of(/--color-ks-([a-z]+(?:-[a-z]+)*):/g, STYLESHEET));

    it('defines each variable in both the dark and the light theme', function() {
        const referenced = new Set(captures_of(VARIABLE_KS, STYLESHEET));

        for (const text of sources.values()) {
            for (const variable of captures_of(VARIABLE_KS, text)) {
                referenced.add(variable);
            }
        }

        expect(referenced.size).toBeGreaterThan(colors.size);

        for (const theme of THEMES) {
            const declared = variables_declared(theme_block(theme));

            const missing = [...referenced].filter(function(variable) {
                assert(variable.length > 0, 'the variable has no name');

                return !declared.has(variable);
            });

            expect({ theme: theme, missing: missing }).toEqual({ theme: theme, missing: [] });
        }
    });

    it('keeps the dark and the light theme to the same variables', function() {
        const dark = [...variables_declared(theme_block('ks-dark'))].sort();
        const light = [...variables_declared(theme_block('ks-light'))].sort();

        expect(dark.length).toBeGreaterThan(0);
        expect(light).toEqual(dark);
    });
});
