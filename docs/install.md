# Install

## Overview

kaleidoscope is one Python package with its interface inside it, and it needs Python 3.11 and Django 4.2 or newer. The package adds no models and no URLs, so there is nothing to migrate and nothing to add to your URLconf.

## Add It To Your Project

1. Install the package.

    ```sh
    pip install django-kaleidoscope
    ```

2. Add these lines at the end of your settings.

    ```python
    INSTALLED_APPS += ['django_kaleidoscope']
    MIDDLEWARE += ['django_kaleidoscope.middleware.KaleidoscopeMiddleware']
    INTERNAL_IPS = ['127.0.0.1']
    ```

3. Run the checks.

    ```sh
    python manage.py check
    ```

4. Start the development server with `DEBUG` on and open any page. The tab on the right edge of the page opens the strip.

The middleware answers each request under `/__kaleidoscope__/` itself and serves its own scripts and stylesheet, so the toolbar needs no static file setup. The app registers the [system checks](checks.md) and creates the launch token in the process that starts the development server, which lets the open strip and panel survive the reload that follows a code change. The middleware runs without the app, but it then has no checks, and the strip closes after each reload.

## Where The Middleware Goes

The end of the list works. A project that has to place it by hand follows three rules.

| Rule | Reason |
|------|--------|
| The middleware sits below `GZipMiddleware`. | The middleware cannot add the toolbar to a page that is already compressed. The `kaleidoscope.W003` check catches this. |
| The middleware sits below `AuthenticationMiddleware` when the show callback reads `request.user`. | The request has no user yet above it. |
| The middleware sits below each middleware whose work the panels should see. | A middleware above it runs before the recording starts and after it ends, so its queries and its time are left out. |

The middleware handles WSGI and ASGI and adapts to a sync or an async view, and it answers a request under `/__kaleidoscope__/` before the view runs, so the middleware below it, the URLconf, and the view never see that request.

## Which Pages Get The Toolbar

The middleware adds the toolbar to a response when each of these holds.

- **The content type**: The type is `text/html` or `application/xhtml+xml`.
- **The status**: The status is from 200 to 299, apart from 204, 205, and 206.
- **The encoding**: The response carries no `Content-Encoding`, and its body decodes with its charset.
- **The size**: The body is at most 10 MiB.
- **The body**: The body has a closing `</body>` tag and does not load the toolbar script already.

A streamed response, a file, a redirect, and an error page, including the technical 500 page, never get the toolbar, but the panels still record them. Each response the middleware records carries an `X-Kaleidoscope-Request-Id` header and the `Server-Timing` entries of its panels.

## Pages And AJAX Requests

The middleware sorts each request into a page or an AJAX request by the headers it carries, and the first rule that matches decides.

| Header | Kind |
|--------|------|
| `X-Requested-With: XMLHttpRequest` | The request is AJAX. |
| `Sec-Fetch-Dest` | The request is AJAX unless the value is `document`, so a `fetch` call, an `XMLHttpRequest`, and a page loaded in an iframe count as AJAX. |
| `Accept`, missing or empty | The request is a page. |
| `Accept` | The request is AJAX unless the value holds `text/html`. |

An AJAX request never gets the toolbar, so an HTML fragment that htmx fetches stays as the view returned it. A client that sends `Accept: */*`, such as curl, counts as AJAX.

## A Content Security Policy

The page loads one module script from `/__kaleidoscope__/static/`, and that script loads the rest of the toolbar from the same directory: a script chunk for the toolbar, a stylesheet, and a script chunk for the SQL formatter. The toolbar fetches its data from the same origin. A policy that allows `'self'` for scripts, styles, and connections loads it with no change.

A policy built on nonces works as well. The middleware reads the nonce from `request._csp_nonce`, where the `ContentSecurityPolicyMiddleware` of Django 6 keeps it, or from `request.csp_nonce`, and it puts the nonce on the toolbar script, which passes it to its stylesheet and to the chunks it imports. That middleware generates the nonce only for a page that uses it, such as through `{{ csp_nonce }}`, and kaleidoscope never asks for one, because a nonce in a policy turns off its `'unsafe-inline'`. A page that uses no nonce loads the toolbar only under a policy that allows it some other way, such as `'self'`.

The Profiling panel shows its report in an iframe of the site, so a policy whose `frame-src`, or `default-src` in its place, leaves out `'self'` hides the report in the panel, and *Open in New Tab* still shows it. The report carries a policy of its own, which allows the inline scripts and styles of its renderer and its fonts from Google Fonts and nothing else, and the `ContentSecurityPolicyMiddleware` of Django 6 leaves that policy in place.

## Under A Script Name

A project served below a path, such as `/app/` through `SCRIPT_NAME` or `FORCE_SCRIPT_NAME`, gets the toolbar below that path. The page loads the script from `/app/__kaleidoscope__/static/kaleidoscope.js`, the toolbar sends each of its requests below the same path, and `KALEIDOSCOPE_IGNORE_PATHS` matches the part of the path below `/app/`.
