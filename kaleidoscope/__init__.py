import sys

import django_kaleidoscope.panels.cache
import django_kaleidoscope.panels.line_profiling
import django_kaleidoscope.panels.memory
import django_kaleidoscope.panels.profiling
import django_kaleidoscope.panels.queries
import django_kaleidoscope.panels.request
import django_kaleidoscope.panels.settings
import django_kaleidoscope.panels.signals
import django_kaleidoscope.panels.static_files
import django_kaleidoscope.panels.templates
import django_kaleidoscope.panels.timer
import django_kaleidoscope.panels.versions

from django_kaleidoscope import (
    apps,
    assertion,
    checks,
    context,
    injector,
    middleware,
    panel,
    panels,
    patch,
    registry,
    router,
    serializer,
    store,
    visibility,
)
from django_kaleidoscope.middleware import KaleidoscopeMiddleware


__all__ = ('KaleidoscopeMiddleware',)

MODULES = (
    apps,
    assertion,
    checks,
    context,
    injector,
    middleware,
    panel,
    panels,
    django_kaleidoscope.panels.cache,
    django_kaleidoscope.panels.line_profiling,
    django_kaleidoscope.panels.memory,
    django_kaleidoscope.panels.profiling,
    django_kaleidoscope.panels.queries,
    django_kaleidoscope.panels.request,
    django_kaleidoscope.panels.settings,
    django_kaleidoscope.panels.signals,
    django_kaleidoscope.panels.static_files,
    django_kaleidoscope.panels.templates,
    django_kaleidoscope.panels.timer,
    django_kaleidoscope.panels.versions,
    patch,
    registry,
    router,
    serializer,
    store,
    visibility,
)


sys.modules.update(
    {
        __name__ + module.__name__.removeprefix(django_kaleidoscope.__name__): module
        for module in MODULES
    },
)
