set shell := ["sh", "-c"]
set windows-shell := ["powershell.exe", "-c"]

python := if os_family() == "windows" { ".venv/Scripts/python.exe" } else { ".venv/bin/python" }
ui := "client"

[doc('Build the interface bundle into the package')]
build:
    bun run --cwd {{ ui }} build

[doc('Type-check the package with ty and the interface with vue-tsc')]
check:
    {{ python }} -m ty check django_kaleidoscope kaleidoscope
    bun run --cwd {{ ui }} typecheck

[doc('Run the continuous integration pipeline')]
ci:
    uv lock --check
    {{ python }} -m ruff check .
    {{ python }} -m ty check django_kaleidoscope kaleidoscope
    {{ python }} -m pytest
    {{ python }} -m pytest -m fuzz
    {{ python }} -m pytest -m simulation
    {{ python }} -m pytest -m packaging
    {{ python }} -m pytest -m e2e
    bun run --cwd {{ ui }} typecheck
    bun run --cwd {{ ui }} lint
    bun run --cwd {{ ui }} test:coverage
    bun run --cwd {{ ui }} build
    git diff --exit-code -- django_kaleidoscope/static

[doc('Build the documentation site and fail on a broken link')]
docs:
    uv run --only-group docs zensical build --strict

[doc('Serve the documentation site with live reload')]
docs-run:
    uv run --only-group docs zensical serve

[doc('Apply the ruff and ESLint fixes')]
fix:
    {{ python }} -m ruff check --fix .
    bun run --cwd {{ ui }} lint --fix

[doc('Lint the tree with tigerstyle-lsp, the Python with ruff, and the interface with ESLint')]
lint:
    tigerstyle-lsp check client django_kaleidoscope example kaleidoscope tests --format concise
    {{ python }} -m ruff check .
    bun run --cwd {{ ui }} lint

[default]
[doc('List every recipe')]
list:
    @just --list

[doc('Apply the example project migrations')]
migrate:
    {{ python }} example/manage.py migrate

[doc('Delete the example database, then migrate and seed a new one')]
[unix]
reset:
    rm -f example/database.sqlite3
    just migrate
    just seed

[doc('Delete the example database, then migrate and seed a new one')]
[windows]
reset:
    if (Test-Path example/database.sqlite3) { Remove-Item -Force example/database.sqlite3 }
    just migrate
    just seed

[doc('Serve the example project on 127.0.0.1:8765')]
run:
    {{ python }} example/manage.py runserver 127.0.0.1:8765

[doc('Capture each panel into docs/assets/screenshot: just screenshot [filter]')]
screenshot *filter:
    {{ python }} example/capture.py {{ filter }}

[doc('Seed the example database')]
seed:
    {{ python }} example/manage.py seed

[doc('Create the virtual environment and install the dependencies and Chromium')]
setup:
    uv venv --python 3.13 --allow-existing .venv
    uv pip install --python {{ python }} -e . --group dev
    {{ python }} -m playwright install chromium
    bun install --cwd {{ ui }} --frozen-lockfile

[doc('Open a Django shell on the example project')]
shell:
    {{ python }} example/manage.py shell

[doc('Run the Python tests: just test [pytest arguments]')]
test *arguments:
    {{ python }} -m pytest {{ arguments }}

[doc('Run every test suite')]
test-all: test test-fuzz test-simulation test-packaging test-e2e test-ts test-ts-fuzz test-ts-simulation

[doc('Run the package and interface tests with coverage')]
test-coverage:
    {{ python }} -m pytest --cov --cov-report=term-missing
    bun run --cwd {{ ui }} test:coverage

[doc('Run the browser end to end tests against a live server: just test-e2e [pytest arguments]')]
test-e2e *arguments:
    {{ python }} -m pytest -m e2e {{ arguments }}

[doc('Run the Hypothesis fuzz tests: just test-fuzz [cases]')]
test-fuzz $FUZZ_CASES="1000":
    {{ python }} -m pytest -m fuzz

[doc('Build the wheel and inspect what it ships: just test-packaging [pytest arguments]')]
test-packaging *arguments:
    {{ python }} -m pytest -m packaging {{ arguments }}

[doc('Run the deterministic simulation tests: just test-simulation [seed count]')]
test-simulation $SIMULATION_SEED_COUNT="40":
    {{ python }} -m pytest -m simulation

[doc('Run the interface tests: just test-ts [vitest arguments]')]
test-ts *arguments:
    bun run --cwd {{ ui }} test {{ arguments }}

[doc('Run the interface fuzz tests: just test-ts-fuzz [cases]')]
test-ts-fuzz $FUZZ_CASES="2000":
    bun run --cwd {{ ui }} test tests/fuzz

[doc('Run the interface simulation tests: just test-ts-simulation [seed count]')]
test-ts-simulation $SIMULATION_SEED_COUNT="40":
    bun run --cwd {{ ui }} test tests/simulation
