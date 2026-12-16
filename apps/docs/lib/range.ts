type Range = { min: number; step: number };

function countDecimals(value: number): number {
    const [, fraction = ""] = String(value).split(".");

    return fraction.length;
}

/** Whether `value` is a whole number of steps above `min`, allowing for float error. */
export function isOnStep(value: number, { min, step }: Range): boolean {
    const steps = (value - min) / step;

    return Math.abs(steps - Math.round(steps)) < 1e-9;
}

/** The grid point nearest `value`, rounded to the decimals `min` and `step` carry. */
export function snapToStep(value: number, { min, step }: Range): number {
    const snapped = min + Math.round((value - min) / step) * step;

    return Number(snapped.toFixed(Math.max(countDecimals(min), countDecimals(step))));
}
