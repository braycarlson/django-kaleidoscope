# Panels

## Overview

There are twelve panels by default, and each one records one side of a request. The strip lists them in the order of the table below, and the Memory, Profiling, and Line Profiler panels start switched off, because each one slows the request it measures and runs alone while it is on.

## The Default Panels

| Panel | Description |
|-------|-------------|
| Timer | The time the request spent below the middleware, with its method, path, status, and content type. |
| Versions | The versions of Python, Django, and each installed package. |
| Request | The view, the user, the permission checks, the session, the parameters, the headers, and the cookies of the request. |
| SQL Queries | Each SQL statement the request ran, with its time, its template line, and its stack. The [SQL Queries](queries.md) page covers it. |
| Templates | Each Django template the page rendered, with its time and its context. |
| Cache | Each call to a cache, with its arguments, its time, and whether a read hit. |
| Static Files | The static files the page links to and each file the finders can serve. |
| Signals | Each signal the request sent, with its receivers and its time, and each signal the project defines. |
| Settings | Each setting of the project, with the secret values masked. |
| Memory | The types of object the request allocated or freed. The [Profiling](profiling.md#memory) page covers it. |
| Profiling | A call tree of the request from a sampling profiler. The [Profiling](profiling.md#profiling) page covers it. |
| Line Profiler | The time of each line of the view. The [Profiling](profiling.md#line-profiler) page covers it. |

A panel left out of `KALEIDOSCOPE_PANELS` is never built, and a panel switched off in the strip records nothing until it is switched back on. The defaults live in `DEFAULT_PANELS`, so a project that drops one filters that list.

```python
from django_kaleidoscope.registry import DEFAULT_PANELS

KALEIDOSCOPE_PANELS = [
    path
    for path in DEFAULT_PANELS
    if path != 'django_kaleidoscope.panels.settings.SettingsPanel'
]
```

## Timer

The Timer panel measures the request from the moment the middleware receives it until the panels have processed the response, so the time of each middleware above kaleidoscope in `MIDDLEWARE` is left out. The panel shows the server type, the method, the path, the status code, the content type, and the total time, and the strip shows the method and the time, such as `GET 189 ms`.

The panel keeps the last page and passes over AJAX requests, but the `Server-Timing` header of each response, AJAX included, carries the time as its `timer_total` entry.

![The Timer panel on the books page of the example project](assets/screenshot/16-timer.png){ loading=lazy width=3840 height=2160 }

## Versions

The Versions panel lists the versions of Python and Django and each installed distribution with its summary line, at most 4,096 of them. The panel builds the list the first time the toolbar asks for it and keeps it for the life of the process, so a package installed while the server runs appears after the next restart. The strip shows the count, such as `28 packages`.

![The Versions panel on the dashboard of the example project](assets/screenshot/17-versions.png){ loading=lazy width=3840 height=2160 }

## Request

The Request panel shows the view that answered the page, with its function, URL name, route, and arguments, and below it the user, the permission checks, the session, the GET and POST parameters, the request and response headers, and the cookies. The panel masks nothing, so a session cookie, an `Authorization` header, and a password in a POST body appear in full.

The Permission Checks section lists each call to `has_perm` and `has_module_perms` that the request made, grouped by permission and result, and it marks a check that passed because the user is an active superuser. The panel watches those two methods on `AnonymousUser` and `PermissionsMixin` while `django.contrib.auth` is installed, so a user model that does not inherit `PermissionsMixin` goes unwatched.

The panel reads the session without marking it as accessed, so the toolbar leaves the `Vary` header of the response as it was, and it passes over AJAX requests. The strip shows the method, the status, and the path, such as `GET 200 /search/`.

![The Request panel on the search page of the example project](assets/screenshot/15-request.png){ loading=lazy width=3840 height=2160 }

## Templates

The Templates panel records each render of a Django template, so a page that extends a base template and includes partials lists each of them, with its time and the keys of its context. A click on a key loads its value one level at a time, and loading a value runs the code that produces it, so a property runs, and a queryset runs its SQL for its first 25 rows and its count.

A string shows its first 10,000 characters and a collection its first 100 items, a model instance shows its concrete fields, a callable shows its name and is never called, and an attribute whose name starts with `_` is refused. The panel leaves out each context key that starts with `_`.

The panel records the Django template engine only, so a Jinja2 template goes unrecorded, and it passes over the renders of an AJAX request. The context of the last page stays in memory until the next page replaces it, along with each object it holds. The strip shows the count and the time, such as `10 templates, 184.89 ms`, and the time adds up the top-level renders only, so an included template is not counted twice.

![The Templates panel on the books page of the example project](assets/screenshot/10-templates.png){ loading=lazy width=3840 height=2160 }

## Cache

The Cache panel records each call the request makes to a cache in `CACHES`, with the alias of the cache, the method, the arguments, the time, and whether a read hit. The arguments appear as text cut at 200 characters, and the value a call returns never appears.

There are four reads, and each one counts as a hit or a miss by these rules. A write shows a dash in place of a result.

| Method | Description |
|--------|-------------|
| `get` | The call hits when the key was in the cache, even with a stored value of `None`. |
| `get_many` | The call hits when each requested key was in the cache. |
| `get_or_set` | The call hits when the key was in the cache, so nothing was set. |
| `has_key` | The call hits when the answer is True. |

The panel wraps `add`, `clear`, `delete`, `delete_many`, `get`, `get_many`, `get_or_set`, `has_key`, `incr`, `set`, and `set_many`. The `decr` method of Django calls `incr`, so a `decr` shows as `INCR`, and an async method such as `aget` reaches the built-in backends through its sync method, so it shows under that name, such as `GET`. A call made inside another one, such as the `get` inside a `get_or_set`, is left out, and `touch`, `incr_version`, and `decr_version` go unrecorded.

The panel records the calls made between the request and response hooks of the middleware, so a call from a `request_started` receiver or from a middleware above kaleidoscope goes unrecorded. The calls of an AJAX request join those of the page, the list keeps the last 50,000, and the next page starts over. The strip shows the count of calls, followed by the hits and misses once there are reads.

![The Cache panel on the cache page of the example project](assets/screenshot/11-cache.png){ loading=lazy width=3840 height=2160 }

## Static Files

The Static Files panel lists each file the staticfiles finders can serve and marks the ones the page links to. The panel finds those by searching the HTML of the page for `STATIC_URL`, so a file that a script loads or a stylesheet pulls in through `url()` goes unmarked.

The panel lists the available files once per process, at most 100,000 of them, so a file added while the server runs appears after a restart, and it passes over AJAX requests and responses that are not HTML. The strip shows both counts, such as `7 used, 140 available`.

![The Static Files panel on the dashboard of the example project](assets/screenshot/13-static-files.png){ loading=lazy width=3840 height=2160 }

## Signals

The Signals panel records each signal the request sends through `send`, `send_robust`, `asend`, or `asend_robust`, grouped by signal and sender, with the receivers, the errors, the time, and the line of your code that sent it. Its second table lists the sixteen signals that Django ships and each `Signal` the loaded modules define, with the receivers connected to each one.

The panel records the sends made between the request and response hooks of the middleware, so `request_started` and `request_finished` never appear, and the time of a send made inside another one counts once, as part of the outer send. There is a limit of 50,000 sends for a request, in at most 1,024 groups, and the sends of an AJAX request join the groups of the page. The strip shows the sends and their time, such as `851 sends, 1.54 ms`, and it shows the receivers and signals instead while the request has sent nothing.

![The Signals panel on the orders page of the example project](assets/screenshot/12-signals.png){ loading=lazy width=3840 height=2160 }

## Settings

The Settings panel lists each uppercase setting of the project, at most 4,096 of them, and it reads them each time it opens. The panel masks the values through the filter Django uses on its error pages, which replaces the value of each setting whose name looks secret with `********`. That masks `SECRET_KEY` and the `PASSWORD` of each database, and the same pattern masks `PASSWORD_HASHERS` and `AUTH_PASSWORD_VALIDATORS` as well.

The copy button of each row gives the setting as `KEY=value`, and the strip shows the count, such as `153 settings`.

![The Settings panel on the dashboard of the example project](assets/screenshot/14-settings.png){ loading=lazy width=3840 height=2160 }
