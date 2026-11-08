set shell := ["sh", "-c"]
set windows-shell := ["powershell.exe", "-c"]

python := if os_family() == "windows" { ".venv/Scripts/python.exe" } else { ".venv/bin/python" }
ui := "client"

[doc('Build the interface bundle')]
build-ui:
    bun run --cwd {{ ui }} build

[doc('Type-check the package with ty')]
check:
    {{ python }} -m ty check django_kaleidoscope kaleidoscope

[doc('Type-check the interface with vue-tsc')]
check-ui:
    bun run --cwd {{ ui }} typecheck

[doc('Run the continuous integration pipeline')]
ci:
    {{ python }} -m ruff check .
    {{ python }} -m ty check django_kaleidoscope kaleidoscope
    {{ python }} -m pytest
    {{ python }} -m pytest -m fuzz
    {{ python }} -m pytest -m simulation
    {{ python }} -m pytest -m packaging
    bun run --cwd {{ ui }} typecheck
    bun run --cwd {{ ui }} lint
    bun run --cwd {{ ui }} test:coverage

[doc('Run the package and interface tests with coverage')]
coverage:
    {{ python }} -m pytest --cov --cov-report=term-missing
    bun run --cwd {{ ui }} test:coverage

[doc('Lint the example, the package, and the tests with tigerstyle-lsp and ruff')]
lint:
    tigerstyle-lsp check client django_kaleidoscope example kaleidoscope tests --format concise
    {{ python }} -m ruff check .

[doc('Lint the interface with eslint')]
lint-ui:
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

[doc('Capture each panel into example/screenshot: just screenshot [filter]')]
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
    bun install --cwd {{ ui }}

[doc('Open a Django shell on the example project')]
shell:
    {{ python }} example/manage.py shell

[doc('Run the unit tests')]
test:
    {{ python }} -m pytest

[doc('Run every test suite')]
test-all: test test-fuzz test-simulation test-packaging test-e2e test-ui test-ui-fuzz test-ui-simulation

[doc('Run the browser end to end tests against a live server')]
test-e2e:
    {{ python }} -m pytest -m e2e

[doc('Run the Hypothesis fuzz tests: just test-fuzz [cases]')]
test-fuzz $FUZZ_CASES="1000":
    {{ python }} -m pytest -m fuzz

[doc('Build the wheel and inspect what it ships')]
test-packaging:
    {{ python }} -m pytest -m packaging

[doc('Run the deterministic simulation tests: just test-simulation [seed count]')]
test-simulation $SIMULATION_SEED_COUNT="40":
    {{ python }} -m pytest -m simulation

[doc('Run the interface tests')]
test-ui:
    bun run --cwd {{ ui }} test

[doc('Run the interface fuzz tests: just test-ui-fuzz [cases]')]
test-ui-fuzz $FUZZ_CASES="2000":
    bun run --cwd {{ ui }} test tests/fuzz

[doc('Run the interface simulation tests: just test-ui-simulation [seed count]')]
test-ui-simulation $SIMULATION_SEED_COUNT="40":
    bun run --cwd {{ ui }} test tests/simulation
