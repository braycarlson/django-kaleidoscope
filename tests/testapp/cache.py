from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.core.cache.backends.base import DEFAULT_TIMEOUT
from django.core.cache.backends.locmem import LocMemCache

if TYPE_CHECKING:
    from collections.abc import Callable


OPERATIONS = ('add', 'clear', 'delete', 'get', 'has_key', 'incr', 'set')
fault_hook: Callable[[str], None] | None = None


def _fault_roll(operation: str) -> None:
    assert operation in OPERATIONS

    if fault_hook is not None:
        fault_hook(operation)


class FaultCache(LocMemCache):
    def add(self, key: str, value: Any, timeout: Any = None, version: int | None = None) -> bool:
        assert len(key) > 0
        assert isinstance(value, int)
        assert timeout in (None, DEFAULT_TIMEOUT)
        assert version is None

        _fault_roll('add')

        return super().add(key, value, timeout, version)

    def clear(self) -> None:
        _fault_roll('clear')

        super().clear()

    def delete(self, key: str, version: int | None = None) -> bool:
        assert len(key) > 0
        assert version is None

        _fault_roll('delete')

        return super().delete(key, version)

    def get(self, key: str, default: Any = None, version: int | None = None) -> Any:
        assert len(key) > 0
        assert not callable(default)
        assert version is None

        _fault_roll('get')

        return super().get(key, default, version)

    def has_key(self, key: str, version: int | None = None) -> bool:
        assert len(key) > 0
        assert version is None

        _fault_roll('has_key')

        return super().has_key(key, version)

    def incr(self, key: str, delta: int = 1, version: int | None = None) -> int:
        assert len(key) > 0
        assert isinstance(delta, int)
        assert version is None

        _fault_roll('incr')

        return super().incr(key, delta, version)

    def set(self, key: str, value: Any, timeout: Any = None, version: int | None = None) -> None:
        assert len(key) > 0
        assert isinstance(value, int)
        assert timeout in (None, DEFAULT_TIMEOUT)
        assert version is None

        _fault_roll('set')

        super().set(key, value, timeout, version)
