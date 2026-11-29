/** Records what a compiled page was built from, so a change to any of it recompiles the page. */
export type BuildInputs = {
    /** A file the page reads, or checks for. */
    addFile: (path: string) => void;
    /** A directory the page lists, so an added or removed entry counts as a change. */
    addDirectory: (path: string) => void;
};

function readMethod(target: unknown, name: string): ((path: string) => void) | undefined {
    if (typeof target !== "object" || target === null || !(name in target)) {
        return undefined;
    }
    const method: unknown = Reflect.get(target, name);
    return typeof method === "function" ? (path) => method.call(target, path) : undefined;
}

/**
 * The build inputs of the page `file` holds. fumadocs-mdx hands remark plugins the
 * bundler's loader as `_compiler`; without a bundler nothing is cached, and the inputs
 * are discarded.
 */
export function toBuildInputs(file: { data: object }): BuildInputs {
    const compiler = "_compiler" in file.data ? file.data._compiler : undefined;
    const addFile = readMethod(compiler, "addDependency");
    const addDirectory = readMethod(compiler, "addContextDependency");

    return {
        addFile: (path) => addFile?.(path),
        addDirectory: (path) => addDirectory?.(path),
    };
}
