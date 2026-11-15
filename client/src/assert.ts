function assert_message(is_present: boolean): void {
    if (is_present) {
        return;
    }

    throw new Error('an assertion carries no message');
}

export class AssertionError extends Error {
    public constructor(message: string) {
        assert_message(message.length > 0);

        super(message);
        this.name = 'AssertionError';
    }
}

export function assert(is_satisfied: boolean, message: string): asserts is_satisfied {
    assert_message(message.length > 0);

    if (is_satisfied) {
        return;
    }

    throw new AssertionError(message);
}
