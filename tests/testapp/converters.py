from __future__ import annotations

import re

from dataclasses import dataclass


@dataclass(frozen=True)
class Color:
    name: str


class ColorConverter:
    regex = '[a-z]{3,12}'

    def to_python(self, value: str) -> Color:
        assert re.fullmatch(self.regex, value) is not None

        return Color(name=value)

    def to_url(self, value: Color) -> str:
        assert isinstance(value, Color)

        return value.name
