import { Field, Fieldset } from "@/components/ui/field";

export function ShippingAddress(): React.JSX.Element {
    return (
        <Fieldset.Root className="w-full max-w-sm">
            <Fieldset.Legend>Shipping address</Fieldset.Legend>
            <Field.Root name="street">
                <Field.Label>Street</Field.Label>
                <Field.Control autoComplete="street-address" />
            </Field.Root>
            <Field.Root name="city">
                <Field.Label>City</Field.Label>
                <Field.Control autoComplete="address-level2" />
            </Field.Root>
            <Field.Root name="country" disabled>
                <Field.Label>Country</Field.Label>
                <Field.Control defaultValue="Japan" />
                <Field.Message>
                    <Field.Description>
                        This store ships within Japan only.
                    </Field.Description>
                </Field.Message>
            </Field.Root>
        </Fieldset.Root>
    );
}
