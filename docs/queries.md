# SQL Queries

## Overview

The SQL Queries panel records each SQL statement a request runs, with its time, its parameters, the template line that ran it, and the stack of your code that led to it. The panel keeps the last page and each AJAX request that followed it, and it groups the statements that repeat across them, so an N+1 query shows up as one group with a count instead of a long run of rows.

![The SQL Queries panel on the books page of the example project](assets/screenshot/03-queries-n-plus-one.png){ loading=lazy width=3840 height=2160 }

## The Header

| Item | Description |
|------|-------------|
| Requests | The count of requests the panel holds. |
| Queries | The count of statements across those requests. |
| Duplicates | The count of runs that repeat a statement with the same SQL and parameters, so a statement that ran three times adds two. |
| Similar Groups | The count of statement shapes that ran more than once, whatever their values. |
| Time | The time of the statements, added up across the requests. |

The `Server-Timing` header of each recorded response that ran SQL carries the count and the time of its statements as its `queries_sql_count` entry.

## Tracking

The *Page* and *AJAX* switches choose which requests the panel records, and both start on. A page load clears the requests the panel holds before it records the new page, each AJAX request joins them, and past 200 requests the oldest drop out. A page load with *Page* off neither records nor clears anything, which keeps a run of AJAX requests together across reloads.

The switches live on the server, so they hold for each browser until the next restart. The trash button clears the requests by hand.

![The dashboard of the example project with its page load and the AJAX request its button sent](assets/screenshot/18-queries-ajax.png){ loading=lazy width=3840 height=2160 }

## The Requests

The table lists each request with its type, method, path, status, statement count, SQL time, total time, and duplicates, sorted by SQL time with the slowest first. The *Duplicates* column counts each statement of the request that ran more than once in the panel with the same SQL and parameters, its first run included, so on a single page it reads higher than the header, which counts the repeats only. The filter matches the path, the method, or the SQL of any statement.

A click on a request opens its statements, and the statements that share their SQL and parameters fold into one row with a `×N` badge. The bar beside each row shows its time in green under 2 ms, orange under 10 ms, and red from 10 ms up, and the line below the SQL names the template and the line that ran it, such as `page/order_list.html:18 {{ order.customer.name }}`.

![The statements of the orders page of the example project, each with the template line that ran it](assets/screenshot/06-queries-orders.png){ loading=lazy width=3840 height=2160 }

## Similar Queries

The *Similar Queries (N+1 Detection)* section lists each statement shape that ran more than once across the requests, with its count, its total time, and an example. The panel finds the shape of a statement by replacing each string and number in its SQL with a placeholder, so a lookup by one id and a lookup by another fall into one group, which is the shape an N+1 query takes: one query for each row of the query before it.

![The Similar Queries section on the books page of the example project](assets/screenshot/04-similar-queries.png){ loading=lazy width=3840 height=2160 }

## Reading An N+1 Query

The `/books/` page of the [example project](example.md) lists sixty books with 882 queries. Each row fetches its author, the publisher of that author, and its own publisher, two properties count and average its reviews, and the template reads its categories and tags, each through a query of its own. The Similar Queries section folds the queries of the page into seven groups, from 60 author lookups to 460 review lookups.

The `/books/optimized/` page lists the same sixty rows with 4 queries. The first is one join that pulls each author and both publishers through `select_related`, with the review count and average as annotations on it, the next two load the categories and the tags through `prefetch_related`, and the last is one `aggregate()` for the totals.

![The SQL Queries panel on the optimized books page of the example project](assets/screenshot/05-queries-optimized.png){ loading=lazy width=3840 height=2160 }

## A Statement

A click on a statement opens it with its duration, its row count, its database, and the number of times the same statement ran, and with sections for the formatted SQL, the raw SQL, the parameters, the template, and the stack trace, each with a copy button. The stack holds the frames of your code only, so the frames of kaleidoscope, the standard library, and each installed package are left out. A statement that raised is recorded as well.

## EXPLAIN

The *Run EXPLAIN* button appears on a statement that starts with `SELECT` or `WITH`, and the server runs the plan inside a transaction that it rolls back. The server refuses an `executemany`, a statement that is not a `SELECT`, a statement cut short at capture, and a statement captured without its parameters. The plan runs with `ANALYZE` and `BUFFERS` on PostgreSQL, so the statement itself runs again, and the panel reads at most 1,000 rows of any plan.

## Limits

| Limit | Description |
|-------|-------------|
| Requests | The panel holds 200 requests, and the oldest drop out first. |
| Statements | The panel records the first 10,000 statements of a request. |
| SQL | The panel cuts a statement at 100,000 characters and its parameters at 10,000. |
| Stack | The panel keeps 256 frames of your code and 64 template frames for each statement. |
| Formatting | The panel shows a statement over 20,000 characters as it was captured, without formatting. |
