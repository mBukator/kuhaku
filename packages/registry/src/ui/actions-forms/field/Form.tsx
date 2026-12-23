"use client";

import { cn } from "@/lib/cn";
import { Form as BaseForm } from "@base-ui/react/form";
import { useMemo, useState, type SubmitEvent } from "react";

import { FormContext } from "./form-context";
import type { FormProps } from "./types";

/** Validates its fields on submit and calls `onFormSubmit` once every field is valid. */
export function Form({
    className,
    onSubmitCapture,
    onFormSubmit,
    ...props
}: FormProps): React.JSX.Element {
    const [submitAttempt, setSubmitAttempt] = useState(0);
    const formContext = useMemo(() => ({ submitAttempt }), [submitAttempt]);

    function handleSubmitCapture(event: SubmitEvent<HTMLFormElement>): void {
        setSubmitAttempt((attempt) => attempt + 1);
        onSubmitCapture?.(event);
    }

    return (
        <FormContext value={formContext}>
            <BaseForm
                {...props}
                className={cn("flex flex-col gap-6", className)}
                onSubmitCapture={handleSubmitCapture}
                onFormSubmit={onFormSubmit ? (values) => onFormSubmit(values) : undefined}
            />
        </FormContext>
    );
}
