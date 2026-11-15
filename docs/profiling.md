# Profiling

## Overview

There are three panels that measure the view itself: Profiling, Line Profiler, and Memory. Each one slows the request it measures, so each one starts switched off, and the switch that turns one of them on turns the other two off and pauses the rest of the panels, which keeps their instrumentation out of its measurement. Switch one on in the strip, reload the page, and open the panel.

The paused panels record nothing new and keep showing their last data until the measuring panel is switched off, and the strip says *Isolation Mode* in the meantime.

## Profiling

The Profiling panel runs pyinstrument, a sampling profiler, over the request and shows its report inside the panel: a call tree of where the time went. The *Open in New Tab* link opens the report on a page of its own, and the copy button beside *Profile* gives the tree as plain text. The strip shows the duration of the profile.

The profiler starts in the request hook of the panel and stops in its response hook, so the report covers the view and each middleware below kaleidoscope. The panel runs its hooks on the event loop beside an async view under ASGI, so the profile follows the view rather than the worker thread. The panel passes over AJAX requests.

![The Profiling panel on the reports page of the example project](assets/screenshot/07-profiling.png){ loading=lazy width=3840 height=2160 }

The report is a page of the site inside an iframe, so a Content Security Policy whose `frame-src` leaves out `'self'` hides it in the panel, and the new tab still shows it. The report carries a policy of its own, which allows its inline scripts and styles and its fonts from Google Fonts, as [A Content Security Policy](install.md#a-content-security-policy) describes.

## Line Profiler

The Line Profiler panel times each line of the view that answered the page. The panel times a function view itself, unwrapped from its decorators, and for a class-based view, it times the handler of the method, such as `get`, and `dispatch`. The timing stops at the lines of those functions, so a line that calls into a model or a service shows the time of the call as a whole, and the Profiling panel follows the call down.

Each function lists its lines with the hits, the time, the share of the time of the function, and the source, and a line gets a stronger color as its share passes 5, 10, 20, and 40 percent. The copy button gives the lines as tab-separated text, and the strip shows the count of functions and the time of the slowest one.

The panel resolves the view through `request.urlconf` when a middleware above kaleidoscope sets one, and through `ROOT_URLCONF` otherwise. Its hooks run on the event loop for an async view, as those of the Profiling panel do, and it passes over AJAX requests.

![The Line Profiler panel on the reports page of the example project](assets/screenshot/08-line-profiler.png){ loading=lazy width=3840 height=2160 }

## Memory

The Memory panel takes a Pympler summary of each object in the process before the view runs and another after it, and it lists each type whose count or size changed, with its category. The *Allocated* rows gained objects, the *Freed* rows lost them, and the *Unchanged* rows kept their count but changed in size, and the panel hides those until their switch turns on. The category chips narrow the list to `builtin`, `stdlib`, `django`, or `project` types.

The panel keeps the 50 rows that changed the most in size, it subtracts the footprint of its own summaries from the change, and it passes over AJAX requests. The *Total Size* and *Total Objects* in its header and the size in the strip describe the whole process after the request, not the change the request made.

![The Memory panel on the memory page of the example project](assets/screenshot/09-memory.png){ loading=lazy width=3840 height=2160 }
