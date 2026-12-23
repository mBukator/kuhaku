"use client";

import { Button } from "@/components/ui/button";
import { Field, Form, type FormErrors, type FormValues } from "@/components/ui/field";
import type { ActionState } from "@/hooks/use-confirmation-hold";
import { useState } from "react";

const SERVER_DELAY_MILLISECONDS = 800;

const MIN_PASSWORD_LENGTH_CHARACTERS = 8;

const TAKEN_EMAIL = "ada@example.com";

function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function validateEmail(value: unknown): string | null {
    if (typeof value !== "string" || value.trim() === "") return "Enter your email.";
    return value.includes("@") ? null : "Enter an email with an @.";
}

function validatePassword(value: unknown): string | null {
    if (typeof value === "string" && value.length >= MIN_PASSWORD_LENGTH_CHARACTERS) {
        return null;
    }
    return `Use ${MIN_PASSWORD_LENGTH_CHARACTERS} or more characters.`;
}

export function SignUp(): React.JSX.Element {
    const [state, setState] = useState<ActionState>("idle");
    const [errors, setErrors] = useState<FormErrors>({});

    async function handleSubmit(values: FormValues): Promise<void> {
        setState("loading");
        await wait(SERVER_DELAY_MILLISECONDS);

        if (values.email === TAKEN_EMAIL) {
            setErrors({ email: "This email already has an account." });
            setState("idle");
            return;
        }

        setErrors({});
        setState("success");
    }

    return (
        <Form
            errors={errors}
            onFormSubmit={(values) => void handleSubmit(values)}
            className="w-full max-w-sm"
        >
            <Field.Root name="email" validate={validateEmail}>
                <Field.Label required>Email</Field.Label>
                <Field.Control autoComplete="email" inputMode="email" />
                <Field.Message>
                    <Field.Description>
                        Try {TAKEN_EMAIL} for a server error.
                    </Field.Description>
                    <Field.Error />
                </Field.Message>
            </Field.Root>
            <Field.Root name="password" validate={validatePassword}>
                <Field.Label required>Password</Field.Label>
                <Field.Control type="password" autoComplete="new-password" />
                <Field.Message>
                    <Field.Description>
                        {MIN_PASSWORD_LENGTH_CHARACTERS} or more characters.
                    </Field.Description>
                    <Field.Error />
                </Field.Message>
            </Field.Root>
            <Button type="submit" state={state} className="self-start">
                Create account
            </Button>
        </Form>
    );
}
