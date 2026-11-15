from __future__ import annotations

import pytest

from django.conf import settings
from django.test import override_settings

from django_kaleidoscope.checks import (
    _is_middleware_class,
    _is_subclass,
    check_ignore_paths,
    check_internal_ips,
    check_middleware,
    check_module_name,
    check_panels,
)


MIDDLEWARE_GZIP = 'django.middleware.gzip.GZipMiddleware'
MIDDLEWARE_KALEIDOSCOPE = 'django_kaleidoscope.middleware.KaleidoscopeMiddleware'
MIDDLEWARE_KALEIDOSCOPE_OLD = 'kaleidoscope.middleware.KaleidoscopeMiddleware'
MIDDLEWARE_SESSION = 'django.contrib.sessions.middleware.SessionMiddleware'
PANEL_TIMER_OLD = 'kaleidoscope.panels.timer.TimerPanel'


def _identifiers(warnings: list) -> list[str]:
    assert isinstance(warnings, list)

    return [warning.id for warning in warnings]


@pytest.mark.parametrize(
    ('middleware', 'expected'),
    [
        ([MIDDLEWARE_KALEIDOSCOPE], []),
        ([MIDDLEWARE_SESSION], ['kaleidoscope.W001']),
        ([MIDDLEWARE_KALEIDOSCOPE, MIDDLEWARE_KALEIDOSCOPE], ['kaleidoscope.W002']),
        ([MIDDLEWARE_KALEIDOSCOPE, MIDDLEWARE_GZIP], ['kaleidoscope.W003']),
        ([MIDDLEWARE_GZIP, MIDDLEWARE_KALEIDOSCOPE], []),
        (['no.such.Middleware', MIDDLEWARE_KALEIDOSCOPE], []),
        ([7, MIDDLEWARE_KALEIDOSCOPE], []),
    ],
)
def test_middleware_check_warns_about_a_missing_doubled_or_misplaced_toolbar(
    middleware: list[str],
    expected: list[str],
) -> None:
    assert isinstance(middleware, list)
    assert isinstance(expected, list)

    with override_settings(MIDDLEWARE=middleware):
        assert _identifiers(check_middleware(None)) == expected


@pytest.mark.parametrize(
    ('callback', 'internal_ips', 'expected'),
    [
        (None, [], ['kaleidoscope.W004']),
        (None, ['127.0.0.1'], []),
        ('tests.testapp.visibility.toolbar_visible', [], []),
    ],
)
def test_internal_ips_check_warns_only_when_nothing_could_show_the_toolbar(
    callback: str | None,
    internal_ips: list[str],
    expected: list[str],
) -> None:
    assert isinstance(callback, str | None)
    assert isinstance(internal_ips, list)
    assert isinstance(expected, list)

    with override_settings(KALEIDOSCOPE_SHOW_CALLBACK=callback, INTERNAL_IPS=internal_ips):
        assert _identifiers(check_internal_ips(None)) == expected


@pytest.mark.parametrize(
    ('overrides', 'expected'),
    [
        ({}, []),
        ({'KALEIDOSCOPE_PANELS': [PANEL_TIMER_OLD]}, ['kaleidoscope.W009']),
        ({'KALEIDOSCOPE_PANELS': PANEL_TIMER_OLD}, []),
        ({'KALEIDOSCOPE_PANELS': [7, PANEL_TIMER_OLD]}, ['kaleidoscope.W009']),
        ({'KALEIDOSCOPE_SHOW_CALLBACK': None}, []),
        ({'KALEIDOSCOPE_SHOW_CALLBACK': 'kaleidoscope.visibility.shown'}, ['kaleidoscope.W009']),
        ({'MIDDLEWARE': [MIDDLEWARE_KALEIDOSCOPE_OLD]}, ['kaleidoscope.W009']),
        ({'MIDDLEWARE': ['kaleidoscopes.Middleware', 'tests.kaleidoscope.Middleware']}, []),
    ],
)
def test_module_name_check_warns_about_each_setting_that_names_the_old_module(
    overrides: dict[str, object],
    expected: list[str],
) -> None:
    assert isinstance(overrides, dict)
    assert isinstance(expected, list)

    with override_settings(**overrides):
        assert _identifiers(check_module_name(None)) == expected


@pytest.mark.parametrize('entry', ['kaleidoscope', 'kaleidoscope.apps.KaleidoscopeConfig'])
def test_module_name_check_names_the_old_installed_apps_entry(entry: str) -> None:
    assert entry.startswith('kaleidoscope')

    installed = [entry if app == 'django_kaleidoscope' else app for app in settings.INSTALLED_APPS]

    with override_settings(INSTALLED_APPS=installed):
        warnings = check_module_name(None)

    assert _identifiers(warnings) == ['kaleidoscope.W009']
    assert warnings[0].msg == f'INSTALLED_APPS names the old module kaleidoscope: {entry!r}.'


@pytest.mark.parametrize(
    ('panels', 'expected'),
    [
        (['django_kaleidoscope.panels.timer.TimerPanel'], []),
        (['django_kaleidoscope.panels.missing.Panel'], ['kaleidoscope.W005']),
        (['django_kaleidoscope.store.QueryStore'], ['kaleidoscope.W006']),
        (['django_kaleidoscope.registry.PANELS_MAX'], ['kaleidoscope.W006']),
    ],
)
def test_panels_check_warns_about_unimportable_and_foreign_panels(
    panels: list[str],
    expected: list[str],
) -> None:
    assert isinstance(panels, list)
    assert isinstance(expected, list)

    with override_settings(KALEIDOSCOPE_PANELS=panels):
        assert _identifiers(check_panels(None)) == expected


@pytest.mark.parametrize(
    ('ignore_paths', 'expected'),
    [
        (['/admin/'], []),
        (('/admin/', '/static/'), []),
        ([], []),
        ('/admin/', ['kaleidoscope.W007']),
        (None, ['kaleidoscope.W007']),
        (['/admin/', 7], ['kaleidoscope.W007']),
    ],
)
def test_ignore_paths_check_warns_about_anything_but_a_list_of_prefixes(
    ignore_paths: object,
    expected: list[str],
) -> None:
    assert isinstance(ignore_paths, list | str | tuple | None)
    assert isinstance(expected, list)

    with override_settings(KALEIDOSCOPE_IGNORE_PATHS=ignore_paths):
        assert _identifiers(check_ignore_paths(None)) == expected


@pytest.mark.parametrize('panels', ['django_kaleidoscope.panels.timer.TimerPanel', None])
def test_panels_check_warns_once_about_panels_that_are_not_a_list(panels: object) -> None:
    assert not isinstance(panels, list | tuple)

    with override_settings(KALEIDOSCOPE_PANELS=panels):
        assert _identifiers(check_panels(None)) == ['kaleidoscope.W008']


@pytest.mark.parametrize('panels', [[7], ['django_kaleidoscope.panels.timer.TimerPanel', None]])
def test_panels_check_warns_once_about_an_entry_that_is_not_a_dotted_path(panels: list) -> None:
    assert not all(isinstance(entry, str) for entry in panels)

    with override_settings(KALEIDOSCOPE_PANELS=panels):
        assert _identifiers(check_panels(None)) == ['kaleidoscope.W008']


def test_subclass_test_refuses_a_base_that_is_not_a_class() -> None:
    with pytest.raises(TypeError, match="base must be a class: 'Panel'"):
        _is_subclass(int, 'Panel')  # ty:ignore[invalid-argument-type]


def test_middleware_test_refuses_a_middleware_class_that_is_not_a_class() -> None:
    with pytest.raises(TypeError, match='middleware_class must be a class: None'):
        _is_middleware_class(None, MIDDLEWARE_GZIP)  # ty:ignore[invalid-argument-type]
