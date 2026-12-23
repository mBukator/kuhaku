"use client";

import { Field } from "@/components/ui/field";
import { useState } from "react";

const HANDLE_PATTERN = /^[a-z0-9-]*$/;

export function ExternalState(): React.JSX.Element {
    const [handle, setHandle] = useState("");
    const isInvalid = !HANDLE_PATTERN.test(handle);

    return (
        <Field.Root name="handle" invalid={isInvalid} className="w-full max-w-sm">
            <Field.Label>Handle</Field.Label>
            <Field.Control
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
            />
            <Field.Message>
                <Field.Description>
                    The last part of your profile address.
                </Field.Description>
                <Field.Error match={isInvalid}>
                    Use lowercase letters, numbers and hyphens.
                </Field.Error>
            </Field.Message>
        </Field.Root>
    );
}
