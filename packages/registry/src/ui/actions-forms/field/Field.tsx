"use client";

import { FieldContext, useFieldContext } from "@/components/ui/label";
import { cn } from "@/lib/cn";
import { Field as BaseField } from "@base-ui/react/field";
import { useMemo, useRef, useState } from "react";

import type {
    FieldControlProps,
    FieldDescriptionProps,
    FieldErrorProps,
    FieldMessageProps,
    FieldRootProps,
} from "./types";
import { useRejectionShake } from "./use-rejection-shake";

const MESSAGE_ENTER_DELAY =
    "delay-[calc(var(--motion-duration-fast)*2/3_+_var(--motion-hold-tight))]";

const CONTROL_FRAME_CLASS = cn(
    "relative flex w-full rounded-md",
    "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']",
    "after:shadow-[0_0_0_2px_var(--background),0_0_0_5px_var(--ring)]",
    "after:opacity-0 after:transition-opacity after:ease-in-out",
    "after:duration-[calc(var(--motion-duration-fast)*2/3)]",
    "has-focus-visible:after:opacity-100 has-focus-visible:after:duration-fast"
);

const CONTROL_CLASS = cn(
    "h-10 w-full min-w-0 rounded-[inherit] border border-input bg-transparent px-3",
    "text-sm text-foreground placeholder:text-muted-foreground",
    "pointer-coarse:h-11 pointer-coarse:text-base",
    "transition-colors duration-[calc(var(--motion-duration-fast)*2/3)] ease-in-out",
    "focus-visible:border-ring focus-visible:shadow-none focus-visible:duration-fast",
    "data-invalid:border-danger data-invalid:duration-default",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50"
);

const MESSAGE_CLASS =
    "group/message -mt-1 grid min-h-5 text-sm leading-5 [grid-template-areas:'message'] *:[grid-area:message]";

const DESCRIPTION_CLASS = cn(
    "text-muted-foreground transition-[opacity,translate] duration-fast ease-out",
    MESSAGE_ENTER_DELAY,
    "group-has-[[data-field-error]:not([data-ending-style],:empty)]/message:translate-y-0.5",
    "group-has-[[data-field-error]:not([data-ending-style],:empty)]/message:opacity-0",
    "group-has-[[data-field-error]:not([data-ending-style],:empty)]/message:delay-0",
    "group-has-[[data-field-error]:not([data-ending-style],:empty)]/message:ease-in-out",
    "group-has-[[data-field-error]:not([data-ending-style],:empty)]/message:duration-[calc(var(--motion-duration-fast)*2/3)]"
);

const ERROR_CLASS = cn(
    "relative z-10 text-danger transition-[opacity,translate] duration-fast ease-out",
    MESSAGE_ENTER_DELAY,
    "data-starting-style:translate-y-0.5 data-starting-style:opacity-0",
    "data-ending-style:translate-y-0.5 data-ending-style:opacity-0",
    "data-ending-style:delay-0 data-ending-style:ease-in-out",
    "data-ending-style:duration-[calc(var(--motion-duration-fast)*2/3)]"
);

/** Groups one control with its label and messages, and validates its value. */
export function FieldRoot({
    validate,
    className,
    ...props
}: FieldRootProps): React.JSX.Element {
    const [isRequired, setIsRequired] = useState(false);
    const fieldContext = useMemo(() => ({ isRequired, setIsRequired }), [isRequired]);

    return (
        <FieldContext value={fieldContext}>
            <BaseField.Root
                {...props}
                validate={validate ? (value) => validate(value) : undefined}
                className={cn("flex flex-col gap-3", className)}
            />
        </FieldContext>
    );
}

/** The field's text input. It shakes when a submit is rejected because of it. */
export function FieldControl({
    className,
    ...props
}: FieldControlProps): React.JSX.Element {
    const frameRef = useRef<HTMLSpanElement>(null);
    const field = useFieldContext();
    useRejectionShake(frameRef);

    return (
        <span ref={frameRef} className={CONTROL_FRAME_CLASS}>
            <BaseField.Control
                aria-required={field?.isRequired ? true : undefined}
                {...props}
                className={cn(CONTROL_CLASS, className)}
            />
        </span>
    );
}

/** Holds the description and errors in one reserved line and announces changes politely. */
export function FieldMessage({
    className,
    ...props
}: FieldMessageProps): React.JSX.Element {
    return <div aria-live="polite" {...props} className={cn(MESSAGE_CLASS, className)} />;
}

/** Help text for the control. It gives way to an error while one shows. */
export function FieldDescription({
    className,
    ...props
}: FieldDescriptionProps): React.JSX.Element {
    return (
        <BaseField.Description {...props} className={cn(DESCRIPTION_CLASS, className)} />
    );
}

/** Shows why the field is invalid: the validation message, or its own children. */
export function FieldError({
    className,
    children,
    ...props
}: FieldErrorProps): React.JSX.Element {
    return (
        <BaseField.Error
            {...props}
            {...(children === undefined ? {} : { children })}
            data-field-error=""
            className={cn(ERROR_CLASS, className)}
        />
    );
}
