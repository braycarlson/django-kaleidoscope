from __future__ import annotations

import pytest

from django_kaleidoscope.assertion import assert_instance, assert_that


def test_assert_instance_passes_an_instance_of_the_type() -> None:
    count = 3

    assert_instance(count, int, 'count')


def test_assert_instance_passes_an_instance_of_a_subclass() -> None:
    flag = True

    assert_instance(flag, int, 'flag')


def test_assert_instance_names_the_value_and_both_types() -> None:
    with pytest.raises(TypeError, match=r'^count must be int, not str$'):
        assert_instance('3', int, 'count')


def test_assert_instance_refuses_a_check_without_a_name() -> None:
    with pytest.raises(ValueError, match='needs the name of its value'):
        assert_instance(3, int, '')


def test_assert_that_passes_a_condition_that_holds() -> None:
    count = 3

    assert_that(count > 0, 'the count is not positive')


def test_assert_that_raises_its_failure_when_the_condition_fails() -> None:
    count = -3

    with pytest.raises(AssertionError, match=r'^the count is not positive$'):
        assert_that(count > 0, 'the count is not positive')


def test_assert_that_refuses_an_assertion_without_a_failure() -> None:
    count = 3

    with pytest.raises(ValueError, match='needs a description of its failure'):
        assert_that(count > 0, '')
