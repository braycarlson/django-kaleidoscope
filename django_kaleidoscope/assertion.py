from __future__ import annotations


def assert_instance(value: object, expected: type, name: str) -> None:
    if not name:
        message = 'an instance check needs the name of its value'
        raise ValueError(message)

    if not isinstance(value, expected):
        message = f'{name} must be {expected.__name__}, not {type(value).__name__}'
        raise TypeError(message)


def assert_that(condition: bool, failure: str) -> None:
    if not failure:
        message = 'an assertion needs a description of its failure'
        raise ValueError(message)

    if not condition:
        raise AssertionError(failure)
