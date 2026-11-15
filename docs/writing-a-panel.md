# Writing A Panel

## Overview

A panel is a subclass of `Panel` that the middleware builds once, with no arguments, and keeps for the life of the process. Each panel records what it needs through hooks that run around each request, and it answers the toolbar with a dict of its data and a line of summary. The threads of the server share the one object, so a panel that keeps its data on itself shows the last request to finish, and a value that has to stay with one request belongs in the `state` of its [context](#the-context).

## An Example

This panel counts the headers of the last page, and it reports the time each request has taken by the moment the middleware collects its `Server-Timing` entry.

```python
import time

from django.http import HttpRequest, HttpResponse, JsonResponse

from django_kaleidoscope.context import KaleidoscopeContext
from django_kaleidoscope.panel import Panel, RequestHook, ResponseHook, ServerTimingMetric


HEADER_COUNTS_EMPTY = {'path': None, 'request_headers': 0, 'response_headers': 0}


class HeaderCountPanel(Panel, RequestHook, ResponseHook):
    panel_id = 'header_count'
    title = 'Header Count'

    def __init__(self) -> None:
        super().__init__()

        self._data = dict(HEADER_COUNTS_EMPTY)

    def get_data(self) -> dict:
        return dict(self._data)

    def get_server_timing(self, context: KaleidoscopeContext) -> list[ServerTimingMetric]:
        elapsed_ms = (time.perf_counter_ns() - context.started_ns) / 1_000_000
        metric = ServerTimingMetric(key='elapsed', description='Header Count', duration=elapsed_ms)

        return [metric]

    def get_summary(self) -> str:
        request_headers = self._data['request_headers']
        response_headers = self._data['response_headers']

        return f'{request_headers} in, {response_headers} out'

    def handle_action(self, action: str, request: HttpRequest) -> HttpResponse | None:
        _ = request

        if action != 'reset':
            return None

        self._data = dict(HEADER_COUNTS_EMPTY)

        return JsonResponse({'reset': True})

    def process_request(self, request: HttpRequest, context: KaleidoscopeContext) -> None:
        context.state[self.panel_id] = len(request.headers)

    def process_response(
        self,
        request: HttpRequest,
        response: HttpResponse,
        context: KaleidoscopeContext,
    ) -> None:
        if context.is_ajax:
            return

        self._data = {
            'path': request.path,
            'request_headers': context.state.get(self.panel_id, 0),
            'response_headers': len(response.headers),
        }
```

Add it after the default panels in your settings, and restart the server.

```python
from django_kaleidoscope.registry import DEFAULT_PANELS

KALEIDOSCOPE_PANELS = [*DEFAULT_PANELS, 'myapp.panels.HeaderCountPanel']
```

The strip then lists *Header Count* with its summary, such as `14 in, 3 out`, and the `Server-Timing` header of each response carries its `header_count_elapsed` entry.

| URL | Description |
|-----|-------------|
| `/__kaleidoscope__/panels/header_count/data/` | The result of `get_data`, as JSON. |
| `/__kaleidoscope__/panels/header_count/action/reset/` | The result of `handle_action('reset', request)`. |
| `/__kaleidoscope__/panels/header_count/enable/` | The switch of the strip, which `disable/` turns back off. |

## The Class

| Attribute | Description | Default |
|-----------|-------------|---------|
| `panel_id` | The id of the panel in its URLs, its `Server-Timing` entries, and the strip, which must be text, not empty, and unique. | `''`. |
| `title` | The name the strip and the header of the panel show. | `''`. |
| `default_enabled` | A flag that starts the panel switched on. | `True`. |
| `follows_view` | A flag that runs the hooks on the event loop beside an async view under ASGI, instead of in the worker thread. | `False`. |
| `isolate` | A flag that makes the panel run alone, as the panels of the [Profiling](profiling.md) page do. | `False`. |

| Method | Description |
|--------|-------------|
| `get_data()` | The data of the panel as a dict. A panel must define it, and the router encodes it with Django's JSON encoder, so a `datetime`, a `Decimal`, a `UUID`, and a lazy string work, and a `NaN` answers with a 500. |
| `get_summary()` | The line of text the strip shows under the title. A panel must define it, and a summary that raises or is not text shows as empty. |
| `get_server_timing(context)` | A list of `ServerTimingMetric` entries for the `Server-Timing` header of each response, AJAX included. Each entry is named `<panel_id>_<key>`, and the default returns none. |
| `handle_action(action, request)` | The response to `/action/<action>/`, where `action` may hold slashes, or `None` for a 404. The default returns `None`. |

A `ServerTimingMetric` takes a `key` that is not empty, a `description`, and a `duration` in milliseconds. The header cuts the name at 64 characters and the description at 200, and it drops a duration that is not finite.

## Hooks

The hooks come from three mixins, and a panel takes the ones it needs.

| Mixin | Description |
|-------|-------------|
| `RequestHook` | The `process_request(request, context)` method, which runs before the view, in the order of `KALEIDOSCOPE_PANELS`. |
| `ResponseHook` | The `process_response(request, response, context)` method, which runs after the view, in the reverse order. |
| `Installable` | The `install()` and `uninstall()` methods, for a panel that patches code outside the request. |

The registry calls `install` on each active panel and `uninstall` on each other one when the middleware is built and again each time a switch changes, so both methods must be safe to call twice in a row. The registry logs a hook that raises on the `django_kaleidoscope.registry` logger and moves on to the next panel, so a broken panel never breaks the page. A view that raises hands the response hooks a 500 response in its place, and under ASGI a client that disconnects hands them a 499.

## The Context

Each hook and `get_server_timing` receive the context of the request.

| Field | Description |
|-------|-------------|
| `asgi` | A flag that is True when the request came through ASGI. |
| `is_ajax` | A flag that is True when the middleware sorted the request as AJAX, as [Pages And AJAX Requests](install.md#pages-and-ajax-requests) describes. |
| `panels` | The panels that are active for this request. |
| `request_id` | The id of the request, which its `X-Kaleidoscope-Request-Id` header carries. |
| `started_ns` | The `time.perf_counter_ns()` value at the moment the middleware received the request. |
| `state` | A dict that each panel shares for this request, which a panel keys by its `panel_id`. |

## In The Toolbar

The strip lists a panel of your own with its title, its summary, and its switch, and the panel opens to a table of the fields and values of its data, with each value that is not text shown as JSON. The strip remembers its switch and its place, and it reopens to the panel after a reload, as it does for a built-in panel.

## Under ASGI

The middleware runs the hooks under ASGI in the worker thread that Django keeps for sync code. A panel with `follows_view` runs its hooks on the event loop instead when the view is async, so a profiler samples the thread that runs the view. Each hook runs in the thread of the request under WSGI.
