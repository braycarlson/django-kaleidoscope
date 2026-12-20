# The Toolbar

## Overview

The toolbar is a tab on the edge of the page that opens into a strip of panels, and a panel opens into a view of what it recorded for the last page. The toolbar draws inside a shadow root and sizes itself in pixels, so the page and the toolbar keep their styles apart. The script the page loads is 2 KB, and it waits until 100 milliseconds after the load event before it requests the rest of the toolbar, so the page paints first and Lighthouse leaves the toolbar out of the first and largest contentful paint of the page.

![The strip beside the books page of the example project](assets/screenshot/02-panel-strip.png){ loading=lazy width=3840 height=2160 }

## The Strip

| Control | Description |
|---------|-------------|
| Tab | The tab, labeled `dk`, opens the strip. A drag moves it up or down its edge, and Enter or Space opens it from the keyboard. |
| Row | A row shows the title and the summary of a panel, and a click opens the panel. A drag moves the row. |
| Switch | The switch turns the panel on or off for the requests that follow, and a panel that is off cannot be opened. |
| Theme | The button switches between the dark and the light theme. |
| Move | The button moves the strip to the other edge of the page. |
| Collapse | The button folds the strip back into the tab, and so do a click on the title and the close button. |

A switch changes the state of the server, so it holds for each browser on that server until the next restart, and the strip replays the switches of your browser when it loads.

## Isolation Mode

The Memory, Profiling, and Line Profiler panels each slow the request they measure, so each one runs alone. The switch that turns one of them on turns the other two off and pauses the rest, which record nothing new and keep showing their last data until it is turned off. The strip says *Isolation Mode* while one of them is on and marks each paused panel.

## A Panel

The view of a panel opens beside the strip, and its header carries a button that copies the data as `key: value` text. A table shows its first 200 rows and offers the rest, and a window below 640 pixels wide gets a back button that returns to the strip. A panel with no view of its own, such as one you write, shows its data as a table of fields and values.

## Requests From The Page

The toolbar watches the `fetch` and `XMLHttpRequest` calls of the page, and 300 milliseconds after the last one answers, it refreshes the strip and the open panel. A request made before the toolbar loads, a `sendBeacon` call, a WebSocket, an `EventSource`, and a request from a worker or an iframe go unwatched, and the next refresh shows what the server recorded for them.

## What The Strip Remembers

The strip keeps its state in the `localStorage` of the site.

| Key | Description |
|-----|-------------|
| `kaleidoscope_preferences` | The order of the rows, the side, the switches, the open panel, the launch token, and whether the strip is closed, open, or showing a panel. |
| `kaleidoscope_tab_top` | The position of the tab on its edge, in pixels. |
| `ks-theme` | The theme, which is `dark` until the button changes it. |

The order, the side, and the switches return on each page load, and the strip reopens to the same panel while the launch token matches. The token lives in the `KALEIDOSCOPE_LAUNCH` environment variable, and the app sets it in the process that starts the server, so the reload of the development server after a code change keeps the strip open and a fresh server closes it. A token you export yourself keeps the strip open across restarts as well.
