from __future__ import annotations

import re
import struct

import pytest

from pathlib import Path


REPOSITORY = Path(__file__).resolve().parents[2]
DOCS = REPOSITORY / 'docs'
FONTS = DOCS / 'assets' / 'fonts'
PNG_HEADER_SIZE = 24
PNG_SIGNATURE = b'\x89PNG\r\n\x1a\n'
ATTRIBUTE = re.compile(r'(?P<name>[\w-]+)=(?P<value>"[^"]*"|\S+)')
FONT_PRELOAD = re.compile(r"'(?P<path>assets/fonts/[^']+)' \| url")
FONT_SOURCE = re.compile(r'url\("\.\./fonts/(?P<name>[^"]+)"\)')
IMAGE = re.compile(r'!\[[^\]]*\]\((?P<path>[^)\s]+)\)(?:\{(?P<attributes>[^}]*)\})?')
LOADING_ADDED = re.compile(r'document\.documentElement\.classList\.add\("(?P<name>[\w-]+)"\)')
LOADING_HIDDEN = re.compile(r'(?m)^html\.(?P<name>[\w-]+) body \{\n    opacity: 0;\n\}')
LOADING_REMOVED = re.compile(r'document\.documentElement\.classList\.remove\("(?P<name>[\w-]+)"\)')
TEMPLATE_BLOCK = re.compile(r'(?ms)^\{% block (?P<name>\w+) %\}\n(?P<body>.*?)^\{% endblock %\}')

IMAGES = tuple(
    pytest.param(match['path'], match['attributes'] or '', id=f'{page.name}:{match["path"]}')
    for page in sorted(DOCS.glob('*.md'))
    for match in IMAGE.finditer(page.read_text())
)


def _png_size(path: Path) -> tuple[int, int]:
    assert path.suffix == '.png'

    with path.open('rb') as handle:
        header = handle.read(PNG_HEADER_SIZE)

    assert len(header) == PNG_HEADER_SIZE
    assert header[:8] == PNG_SIGNATURE
    assert header[12:16] == b'IHDR'

    width, height = struct.unpack('>II', header[16:24])
    return width, height


@pytest.mark.parametrize(('path', 'attributes'), IMAGES)
def test_each_docs_image_declares_its_intrinsic_size(path: str, attributes: str) -> None:
    assert (DOCS / path).is_file()
    assert attributes

    declared = {
        match['name']: match['value'].strip('"')
        for match in ATTRIBUTE.finditer(attributes)
    }

    width, height = _png_size(DOCS / path)

    assert declared.get('width') == str(width)
    assert declared.get('height') == str(height)


def test_the_docs_show_images() -> None:
    assert IMAGES


def test_the_loading_class_is_added_hidden_and_removed() -> None:
    template = (REPOSITORY / 'overrides' / 'main.html').read_text()
    stylesheet = (DOCS / 'assets' / 'stylesheets' / 'brand.css').read_text()
    blocks = {match['name']: match['body'] for match in TEMPLATE_BLOCK.finditer(template)}
    added = {match['name'] for match in LOADING_ADDED.finditer(blocks['extrahead'])}
    hidden = {match['name'] for match in LOADING_HIDDEN.finditer(stylesheet)}
    removed = {match['name'] for match in LOADING_REMOVED.finditer(blocks['scripts'])}

    assert added
    assert added == hidden == removed


def test_the_preloaded_declared_and_shipped_fonts_match() -> None:
    template = (REPOSITORY / 'overrides' / 'main.html').read_text()
    stylesheet = (DOCS / 'assets' / 'stylesheets' / 'brand.css').read_text()
    preloaded = sorted(match['path'] for match in FONT_PRELOAD.finditer(template))
    declared = sorted(f'assets/fonts/{match["name"]}' for match in FONT_SOURCE.finditer(stylesheet))
    shipped = sorted(f'assets/fonts/{path.name}' for path in FONTS.glob('*.woff2'))

    assert shipped
    assert preloaded == declared == shipped
