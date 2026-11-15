# Example Project

## Overview

The `example/` directory holds a Django bookstore that is slow on purpose, so each panel has something to find. Its columns carry no `db_index`, its model properties open a query each time they are read, and its aggregates are folded in Python rather than in the database. Each page names its own mistakes in a note above its content.

## Run It

The recipes need `just`, `uv`, and `bun`. The settings of the example turn `DEBUG` on and list `127.0.0.1` in `INTERNAL_IPS`, so the toolbar shows on each page.

1. Create the virtual environment, install the package with its development dependencies, and fetch Chromium and the dependencies of the interface.

    ```sh
    just setup
    ```

2. Create the database and seed it.

    ```sh
    just reset
    ```

3. Serve the project on `127.0.0.1:8765`.

    ```sh
    just run
    ```

## The Pages

| Page | Panel | Description |
|------|-------|-------------|
| `/` | SQL Queries | The dashboard runs eight `COUNT` queries where one aggregate would do, and its publisher table and review list add two queries per row. Its button sends a request to `/api/books/` after the page loads. |
| `/books/` | SQL Queries | The catalog reads the author, publishers, categories, and tags of each row with queries of their own, and two properties open another query per row. |
| `/books/optimized/` | SQL Queries | The same sixty rows come from `select_related`, `prefetch_related`, and `Count` and `Avg` annotations. |
| `/authors/` | SQL Queries | The page loads each book of each author and each review of each book, then ranks the authors in Python. |
| `/customers/` | SQL Queries | The page loads each order of each customer and each line item of each order, and it adds up the spend in Python. |
| `/orders/` | SQL Queries | The template walks the order, the item, the book, and the author, and each level queries inside the loop above it. |
| `/search/` | SQL Queries | The search runs three `icontains` scans that no index can serve, then queries the author, publisher, and reviews of each result. |
| `/reports/` | Line Profiler | The report counts ratings in a Python loop and rebuilds the revenue of each book inside another. |
| `/cache/` | Cache | The page reads forty keys one at a time instead of through `get_many`, and its `get_or_set` falls back to a `COUNT` over the whole book table. A `request_started` receiver reads two more keys before the middleware runs, where the panel cannot see them. |
| `/memory/` | Memory | The page builds forty thousand dictionaries and keeps four thousand of them in a module-level list after the response, so the process grows with each request. |

## Query Counts

| Page | Queries | Total |
|------|---------|-------|
| `/books/` | 882 | 277 ms |
| `/search/` | 1603 | 444 ms |
| `/authors/` | 673 | 194 ms |
| `/reports/` | 602 | 169 ms |
| `/customers/` | 503 | 143 ms |
| `/orders/` | 327 | 287 ms |
| `/` | 96 | 38 ms |
| `/books/optimized/` | 4 | 33 ms |

The totals come from one run on a development machine. The `/books/optimized/` page renders the same sixty rows as `/books/`, which is the difference between 882 queries and 4, and the [SQL Queries](queries.md) page reads the two side by side.

## Screenshots

The `just screenshot` recipe opens each page in Chromium and captures its panel into `docs/assets/screenshot/`, which these pages show. The recipe serves the project itself when nothing answers on `127.0.0.1:8765`, and it needs the database that `just reset` creates. A filter captures only the screenshots whose names contain it.

```sh
just screenshot queries
```
