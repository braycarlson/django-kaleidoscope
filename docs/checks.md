# System Checks

## Overview

There are nine system checks, and each one is a warning, so none of them stops the server. The checks run with `manage.py check`, `runserver`, and each other command that runs them, and only while `django_kaleidoscope` is in `INSTALLED_APPS`.

## Checks

| Check | Description |
|-------|-------------|
| `kaleidoscope.W001` | The middleware is missing from the first 256 entries of `MIDDLEWARE`, and the next two middleware checks are skipped. |
| `kaleidoscope.W002` | The middleware appears more than once in `MIDDLEWARE`, and the gzip check is skipped. |
| `kaleidoscope.W003` | The middleware sits above the last `GZipMiddleware`, so a page reaches it compressed and gets no toolbar. |
| `kaleidoscope.W004` | The `INTERNAL_IPS` setting is empty and `KALEIDOSCOPE_SHOW_CALLBACK` is unset, so no request sees the toolbar. |
| `kaleidoscope.W005` | An entry among the first 64 of `KALEIDOSCOPE_PANELS` does not import. |
| `kaleidoscope.W006` | An entry of `KALEIDOSCOPE_PANELS` names something that is not a `Panel` subclass, such as a module or a function. |
| `kaleidoscope.W007` | The `KALEIDOSCOPE_IGNORE_PATHS` setting is not a list or tuple of text. The middleware ignores nothing when the value is not a list or tuple, and it skips each entry that is not text. |
| `kaleidoscope.W008` | The `KALEIDOSCOPE_PANELS` setting is not a list or tuple of text, and the panel checks are skipped. |
| `kaleidoscope.W009` | A setting names the old module `kaleidoscope`, which still works as an alias of `django_kaleidoscope` until a later release removes it. |

The middleware checks import each entry of `MIDDLEWARE`, so a subclass of `KaleidoscopeMiddleware` or of `GZipMiddleware` counts as the class itself. The W004 check leaves `DEBUG` alone, so it fires with `DEBUG` off as well, and the W009 check reads `INSTALLED_APPS`, `KALEIDOSCOPE_PANELS`, `KALEIDOSCOPE_SHOW_CALLBACK`, and `MIDDLEWARE`, with one warning for each setting.

## What The Checks Leave To The Middleware

A few mistakes have no check, because the middleware raises for each of them when it is built, so the server reports them before it serves a page.

- **Too many panels**: A `KALEIDOSCOPE_PANELS` with more than 64 entries.
- **Repeated ids**: A pair of panels with the same `panel_id`.
- **The show callback**: A `KALEIDOSCOPE_SHOW_CALLBACK` that is not text, does not import, or cannot be called.
