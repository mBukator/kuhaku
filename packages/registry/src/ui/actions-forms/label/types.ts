import type { ComponentProps } from "react";

export type LabelProps = ComponentProps<"label"> & {
    /** Shows the required marker and sets aria-required on the field's control. */
    required?: boolean;
};
