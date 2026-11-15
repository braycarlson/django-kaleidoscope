# kaleidoscope

## Overview

kaleidoscope is a debug toolbar for Django. Each page you open in development carries a strip of panels for the SQL the page ran, the templates it rendered, its cache calls and signals, and a profile of its view, and the SQL panel folds a statement that repeats with new parameters into one row, so an N+1 query shows up while you build the page.

![The SQL Queries panel on the books page of the example project](assets/screenshot/03-queries-n-plus-one.png){ loading=lazy width=3840 height=2160 }

## Get Started

1. [Install the package](install.md).
2. Open a page of your project and click the tab on its right edge.
3. Open the [SQL Queries](queries.md) panel.

## How It Works

The middleware records each request, and the toolbar shows what the panels recorded.

- **Recording**: The middleware passes each request to the active panels before the view runs and again after it, and each panel keeps what it saw in the memory of the process. The SQL Queries, Cache, and Signals panels also record a request the page sends after it loads, such as a `fetch` call, beside the page.
- **Showing**: The middleware adds a mount point and one module script before the last `</body>` of each full HTML page. The script draws the toolbar inside a shadow root and asks the server for the data of a panel when the panel opens.
- **Refreshing**: The toolbar watches the `fetch` and `XMLHttpRequest` calls of the page, and the strip and the open panel refresh after each one finishes.

The toolbar shows when `DEBUG` is on and the address of the request is in `INTERNAL_IPS`, and a project that sets `KALEIDOSCOPE_SHOW_CALLBACK` replaces that test with a function of its own. A request that the test hides passes through the middleware untouched, and each URL under `/__kaleidoscope__/` answers it with a 404.

## Limits

These are the places kaleidoscope stops.

| Limit | Description |
|-------|-------------|
| Exposure | The Request panel shows each cookie, header, POST field, and session value unmasked, and the toolbar changes its state through GET requests that only the visibility test and the `Sec-Fetch-Site` header guard. The toolbar belongs on a development server, and anyone a show callback admits sees all of it. |
| Process | Each recording lives in the memory of the process that served it. A restart clears it, and each worker of a server with several processes keeps its own. |
| Sharing | Each panel keeps the last page it saw, so two browsers on one server see the same data, and a page load in one tab clears the SQL history of another. |
| Responses | The toolbar appears on a successful HTML page. A redirect, an error page, a streamed response, a compressed response, and a page over 10 MiB are recorded without it. |
| Templates | The Templates panel records the Django template engine, so a Jinja2 template goes unrecorded. |
| Panels | A project loads at most 64 panels. |
