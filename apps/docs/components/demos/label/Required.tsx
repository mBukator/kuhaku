import { Field } from "@/components/ui/field";

export function Required(): React.JSX.Element {
    return (
        <Field.Root name="display-name" className="w-full max-w-sm">
            <Field.Label required>Display name</Field.Label>
            <Field.Control autoComplete="nickname" />
        </Field.Root>
    );
}
