from __future__ import annotations

import shutil
import subprocess
import zipfile

import pytest

from pathlib import Path


pytestmark = pytest.mark.packaging
REPOSITORY = Path(__file__).resolve().parents[2]
PACKAGE_DIRECTORIES = ('django_kaleidoscope', 'kaleidoscope')
PROJECT_FILES = ('LICENSE', 'README.md', 'pyproject.toml')
FRONTEND_MARKERS = ('client/', 'node_modules')

SHIPPED_ASSETS = frozenset({
    'django_kaleidoscope/py.typed',
    'django_kaleidoscope/static/kaleidoscope/kaleidoscope-sql-formatter.js',
    'django_kaleidoscope/static/kaleidoscope/kaleidoscope-toolbar.js',
    'django_kaleidoscope/static/kaleidoscope/kaleidoscope.css',
    'django_kaleidoscope/static/kaleidoscope/kaleidoscope.js',
    'django_kaleidoscope/templates/kaleidoscope/shell.html',
})

SHIPPED_DIRECTORIES = frozenset({
    'django_kaleidoscope',
    'django_kaleidoscope/panels',
    'kaleidoscope',
})


def _project_copied(target: Path) -> None:
    assert target.is_dir()

    ignored = shutil.ignore_patterns('__pycache__', 'coverage', 'node_modules')

    for name in (*PACKAGE_DIRECTORIES, 'client'):
        shutil.copytree(REPOSITORY / name, target / name, ignore=ignored)

    for name in PROJECT_FILES:
        shutil.copy2(REPOSITORY / name, target / name)

    modules = REPOSITORY / 'client' / 'node_modules'

    if modules.is_dir():
        (target / 'client' / 'node_modules').symlink_to(modules)


@pytest.fixture(scope='module')
def wheel_names(tmp_path_factory: pytest.TempPathFactory) -> list[str]:
    assert isinstance(tmp_path_factory, pytest.TempPathFactory)

    uv = shutil.which('uv')

    if uv is None:
        pytest.skip('uv is not installed')

    project = tmp_path_factory.mktemp('project')
    output = tmp_path_factory.mktemp('wheel')

    _project_copied(project)

    subprocess.run(
        [uv, 'build', '--wheel', '--out-dir', str(output), str(project)],
        capture_output=True,
        check=True,
    )

    wheel = next(output.glob('*.whl'))

    with zipfile.ZipFile(wheel) as archive:
        return archive.namelist()


def test_the_wheel_ships_only_the_package_and_its_assets(wheel_names: list[str]) -> None:
    assert len(wheel_names) > 0

    shipped = [Path(name) for name in wheel_names if name.split('/')[0] in PACKAGE_DIRECTORIES]
    python_directories = {path.parent.as_posix() for path in shipped if path.suffix == '.py'}
    assets = {path.as_posix() for path in shipped if path.suffix != '.py'}

    assert python_directories == SHIPPED_DIRECTORIES
    assert assets == SHIPPED_ASSETS


def test_the_wheel_ships_no_frontend_source_or_dependencies(wheel_names: list[str]) -> None:
    assert len(wheel_names) > 0

    leaked = [name for name in wheel_names if any(marker in name for marker in FRONTEND_MARKERS)]

    assert leaked == []
