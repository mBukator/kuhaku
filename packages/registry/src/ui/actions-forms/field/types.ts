import type { ComponentProps } from "react";

export type FieldValidationMode = "onSubmit" | "onBlur" | "onChange";

export type FormErrors = Record<string, string | string[]>;

export type FormValues = Record<string, unknown>;

export type FormProps = ComponentProps<"form"> & {
    /** Server errors keyed by field name. They clear when that field's value changes. */
    errors?: FormErrors;
    /**
     * When fields validate. After a rejected `onSubmit`, they validate again on every
     * change. A field's own `validationMode` wins over this one.
     *
     * @default "onSubmit"
     */
    validationMode?: FieldValidationMode;
    /** Runs only when every field is valid, with the values keyed by field name. */
    onFormSubmit?: (values: FormValues) => void;
};

export type FieldRootProps = ComponentProps<"div"> & {
    /** The key of this field's value in `onFormSubmit` and of its message in `errors`. */
    name: string;
    /** Returns the error message for an invalid value, or `null` when it is valid. */
    validate?: (value: unknown) => string | null;
    /** When this field validates, in place of the form's `validationMode`. */
    validationMode?: FieldValidationMode;
    /**
     * Disables the control, dims the label and skips validation. An `invalid` prop or a
     * server error still marks the field invalid, but never blocks a submit.
     *
     * @default false
     */
    disabled?: boolean;
    /**
     * Marks the field invalid from outside, for state held by another library. Inside a
     * form it rejects the submit until you clear it. It carries no message of its own:
     * pass one as the children of an error with `match` set.
     */
    invalid?: boolean;
};

export type FieldControlProps = ComponentProps<"input">;

export type FieldMessageProps = ComponentProps<"div">;

export type FieldDescriptionProps = ComponentProps<"p">;

export type FieldErrorProps = ComponentProps<"div"> & {
    /**
     * When to show the error. `true` always shows it; a `ValidityState` key, such as
     * `"valueMissing"`, shows it for that failure only. Without it, or with `false`, the
     * error shows when validation fails or the form's `errors` names this field.
     */
    match?: boolean | keyof ValidityState;
};

export type FieldsetRootProps = ComponentProps<"fieldset">;

export type FieldsetLegendProps = ComponentProps<"div">;
