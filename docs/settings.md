# Settings

## Overview

Each setting is optional and lives in your Django settings.

```python
KALEIDOSCOPE_IGNORE_PATHS = ['/admin/', '/media/']
```

## Keys

| Setting | Description | Default |
|---------|-------------|---------|
| `INTERNAL_IPS` | The addresses that see the toolbar while `DEBUG` is on, matched exactly against `REMOTE_ADDR`. | `[]`. |
| `KALEIDOSCOPE_IGNORE_PATHS` | The path prefixes the middleware passes over, matched against the path below the script name. | `[]`. |
| `KALEIDOSCOPE_PANELS` | The dotted paths of the panels to load, at most 64, in the default order of the strip. | The twelve default panels. |
| `KALEIDOSCOPE_SHOW_CALLBACK` | The dotted path of a function that takes the request and returns whether it sees the toolbar, in place of the `DEBUG` and `INTERNAL_IPS` test. | `None`. |

The middleware reads `KALEIDOSCOPE_PANELS` and `KALEIDOSCOPE_SHOW_CALLBACK` once, when the server builds it, so a change to either needs a restart. The middleware reads `KALEIDOSCOPE_IGNORE_PATHS`, `DEBUG`, and `INTERNAL_IPS` on each request.

## Panels

The defaults live in `DEFAULT_PANELS`, so a project adds a panel of its own after them or leaves one of them out.

```python
from django_kaleidoscope.registry import DEFAULT_PANELS

KALEIDOSCOPE_PANELS = [*DEFAULT_PANELS, 'myapp.panels.HeaderCountPanel']
```

Each entry is the dotted path of a `Panel` subclass, and the middleware builds each panel once, with no arguments. Each of these stops the middleware from being built, with an error that names the fault: a value that is not a list or tuple, more than 64 entries, an entry that is not text, a path that does not import, an object that is not a `Panel` subclass, and two panels with the same `panel_id`. The `kaleidoscope.W005`, `kaleidoscope.W006`, and `kaleidoscope.W008` checks name most of these at startup.

## The Show Callback

The callback replaces the whole test, including `DEBUG`, so a callback that returns True shows the toolbar with `DEBUG` off. The middleware calls it on each request, the requests of the toolbar included, and reads its result as True or False.

```python
def toolbar_shown(request):
    return request.user.is_staff
```

```python
KALEIDOSCOPE_SHOW_CALLBACK = 'myapp.debug.toolbar_shown'
```

The callback may be a function or a coroutine function, and the middleware adapts it to a sync or an async request. A callback that raises hides the toolbar for that request, and the error goes to the `django_kaleidoscope.visibility` logger. A value that is not a dotted path, a path that does not import, and a target that cannot be called each stop the middleware from being built. A callback that reads `request.user` needs the middleware below `AuthenticationMiddleware`.

## The Default Test

The default test shows the toolbar when `DEBUG` is on and `REMOTE_ADDR` is in `INTERNAL_IPS`. The match is exact, with no address ranges and no `X-Forwarded-For`, so a server behind Docker or a proxy sees the address of the proxy, and that address goes in `INTERNAL_IPS`.

## Ignored Paths

An entry of `KALEIDOSCOPE_IGNORE_PATHS` is a prefix of the path, and a request below it passes through the middleware untouched, with no recording and no toolbar. The URLs of the toolbar are never ignored. An entry that is not text is skipped, and a value that is not a list or tuple ignores nothing, which the `kaleidoscope.W007` check reports.
