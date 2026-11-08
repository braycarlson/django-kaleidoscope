from __future__ import annotations

import importlib.util
import pkgutil
import sys

import pytest

import django_kaleidoscope
import kaleidoscope

from django.apps import AppConfig
from django.conf import settings
from django.test import Client, override_settings
from django.utils.module_loading import import_string

from django_kaleidoscope.checks import check_middleware, check_module_name, check_panels
from django_kaleidoscope.middleware import KaleidoscopeMiddleware
from django_kaleidoscope.registry import DEFAULT_PANELS

from tests.toolbar import PANEL_IDS_DEFAULT, panels_listed, shell_text


MIDDLEWARE_OLD = 'kaleidoscope.middleware.KaleidoscopeMiddleware'
PACKAGE_PREFIX = django_kaleidoscope.__name__ + '.'

APP_ENTRIES = (
    'django_kaleidoscope',
    'kaleidoscope',
    'kaleidoscope.apps.KaleidoscopeConfig',
)

MODULE_NAMES = tuple(
    sorted(
        info.name.removeprefix(PACKAGE_PREFIX)
        for info in pkgutil.walk_packages(django_kaleidoscope.__path__, PACKAGE_PREFIX)
    ),
)


def _apps_installed_by_the_old_name() -> list[str]:
    return [
        'kaleidoscope' if app == django_kaleidoscope.__name__ else app
        for app in settings.INSTALLED_APPS
    ]


@pytest.mark.parametrize('name', MODULE_NAMES)
def test_each_module_answers_to_its_old_name(name: str) -> None:
    assert name in MODULE_NAMES

    old = sys.modules.get(f'kaleidoscope.{name}')

    assert old is not None
    assert old is sys.modules.get(f'{PACKAGE_PREFIX}{name}')


def test_the_old_package_reaches_each_module_by_attribute() -> None:
    assert kaleidoscope.apps is django_kaleidoscope.apps
    assert kaleidoscope.middleware is django_kaleidoscope.middleware
    assert kaleidoscope.panels.queries is django_kaleidoscope.panels.queries


@pytest.mark.parametrize('path', DEFAULT_PANELS)
def test_each_old_default_panel_path_is_the_panel_class_itself(path: str) -> None:
    assert path.startswith(PACKAGE_PREFIX)

    old = 'kaleidoscope.' + path.removeprefix(PACKAGE_PREFIX)

    assert import_string(old) is import_string(path)


@pytest.mark.parametrize('entry', APP_ENTRIES)
def test_each_app_entry_loads_the_one_app_config(entry: str) -> None:
    assert entry in APP_ENTRIES

    config = AppConfig.create(entry)

    assert config.label == 'kaleidoscope'
    assert config.module is django_kaleidoscope
    assert config.name == django_kaleidoscope.__name__


def test_the_old_package_exports_the_middleware() -> None:
    assert kaleidoscope.KaleidoscopeMiddleware is KaleidoscopeMiddleware
    assert kaleidoscope.__all__ == ('KaleidoscopeMiddleware',)


def test_an_old_path_to_a_missing_module_is_missing() -> None:
    assert importlib.util.find_spec('kaleidoscope.missing') is None

    with pytest.raises(ModuleNotFoundError, match=r"No module named 'kaleidoscope\.missing'"):
        import_string('kaleidoscope.missing.Panel')


def test_old_names_pass_the_middleware_and_panel_checks_and_draw_the_rename_warning() -> None:
    panels = ['kaleidoscope.panels.timer.TimerPanel']

    with override_settings(MIDDLEWARE=[MIDDLEWARE_OLD], KALEIDOSCOPE_PANELS=panels):
        assert check_middleware(None) == []
        assert check_panels(None) == []
        assert [warning.id for warning in check_module_name(None)] == ['kaleidoscope.W009'] * 2


@pytest.mark.django_db
def test_a_project_still_configured_with_the_old_names_shows_the_toolbar() -> None:
    installed = _apps_installed_by_the_old_name()

    with override_settings(INSTALLED_APPS=installed, MIDDLEWARE=[MIDDLEWARE_OLD]):
        client = Client(raise_request_exception=False)
        response = client.get('/plain/')
        panels = panels_listed(client)

    assert response.status_code == 200
    assert response.content.decode().count(shell_text()) == 1
    assert tuple(panel['id'] for panel in panels) == PANEL_IDS_DEFAULT
