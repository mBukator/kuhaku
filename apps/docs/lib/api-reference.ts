import { existsSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import ts from "typescript";

import type { BuildInputs } from "./build-dependency";
import { isOnStep } from "./range";

/** The `@min`, `@max` and `@step` of a number prop, which the playground offers as a range. */
export type ApiRange = {
    min: number;
    max: number;
    step: number;
};

export type ApiProperty = {
    name: string;
    type: string;
    /** The values of a string-literal union, which the playground offers as a select. */
    options?: string[];
    range?: ApiRange;
    isOptional: boolean;
    defaultValue?: string;
    description: string;
};

type ReadApiReferenceOptions = {
    /** The exported type to read; defaults to `<Name>Props`. */
    typeName?: string;
    /** Records every file read, so a docs page built from them recompiles when one changes. */
    inputs?: BuildInputs;
};

const APP_ROOT = process.cwd();
const INSTALL_DIRECTORY = join(APP_ROOT, "installed");
const TSCONFIG_PATH = join(APP_ROOT, "tsconfig.json");
const TYPE_FORMAT =
    ts.TypeFormatFlags.NoTruncation |
    ts.TypeFormatFlags.InTypeAlias |
    ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

/** Reads the docs tsconfig, whose `paths` resolve the installed files' `@/` imports. */
function readCompilerOptions(): ts.CompilerOptions {
    const parsed = ts.getParsedCommandLineOfConfigFile(
        TSCONFIG_PATH,
        {},
        {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
                throw new Error(
                    ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")
                );
            },
        }
    );

    if (parsed === undefined)
        throw new Error("apps/docs/tsconfig.json could not be read");

    return { ...parsed.options, noEmit: true, incremental: false };
}

function toPascalCase(name: string): string {
    return name
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join("");
}

function isInstalledFile(fileName: string): boolean {
    const fromInstall = relative(INSTALL_DIRECTORY, fileName);

    return !fromInstall.startsWith("..") && !isAbsolute(fromInstall);
}

/**
 * The component's own declaration of a property, if it has one. A prop that shares its
 * name with a native attribute, such as `color` on a `div`, still has one.
 */
function findOwnDeclaration(property: ts.Symbol): ts.Declaration | undefined {
    return property.declarations?.find((declaration) =>
        isInstalledFile(declaration.getSourceFile().fileName)
    );
}

type OwnProperty = { property: ts.Symbol; declaration: ts.Declaration };

/**
 * The component's own properties in source order: by the file each first appears in,
 * then by position. The checker lists an intersection's native members first, so a prop
 * that shadows one would otherwise jump to the top.
 */
function readOwnProperties(properties: ts.Symbol[]): OwnProperty[] {
    const ownProperties = properties.flatMap((property) => {
        const declaration = findOwnDeclaration(property);
        return declaration === undefined ? [] : [{ property, declaration }];
    });
    const fileOrder = [
        ...new Set(ownProperties.map(({ declaration }) => declaration.getSourceFile())),
    ];

    return ownProperties.toSorted(
        (left, right) =>
            fileOrder.indexOf(left.declaration.getSourceFile()) -
                fileOrder.indexOf(right.declaration.getSourceFile()) ||
            left.declaration.pos - right.declaration.pos
    );
}

/** Reads a string-literal union in source order, following type aliases to their declaration. */
function readDeclaredLiterals(
    node: ts.TypeNode | undefined,
    checker: ts.TypeChecker
): string[] | undefined {
    if (node === undefined) return undefined;
    if (ts.isTypeReferenceNode(node)) {
        const symbol = checker.getSymbolAtLocation(node.typeName);
        const target =
            symbol !== undefined && (symbol.flags & ts.SymbolFlags.Alias) !== 0
                ? checker.getAliasedSymbol(symbol)
                : symbol;
        const alias = target?.declarations?.find(ts.isTypeAliasDeclaration);
        return readDeclaredLiterals(alias?.type, checker);
    }
    if (!ts.isUnionTypeNode(node)) return undefined;

    const literals = node.types.flatMap((member) =>
        ts.isLiteralTypeNode(member) && ts.isStringLiteral(member.literal)
            ? [member.literal.text]
            : []
    );

    return literals.length === node.types.length ? literals : undefined;
}

function readTag(tags: ts.JSDocTagInfo[], name: string): string | undefined {
    const tag = tags.find((each) => each.name === name);

    return tag === undefined ? undefined : ts.displayPartsToString(tag.text).trim();
}

function readNumberTag(
    propertyName: string,
    tags: ts.JSDocTagInfo[],
    name: string
): number {
    const text = readTag(tags, name);
    const value = text === undefined || text === "" ? Number.NaN : Number(text);
    if (!Number.isFinite(value)) {
        throw new Error(`${propertyName}: a number prop needs a numeric @${name}`);
    }

    return value;
}

/** The range a number prop declares; throws when it is missing, empty, or misses its default. */
function readRange(
    propertyName: string,
    tags: ts.JSDocTagInfo[],
    defaultValue: string | undefined
): ApiRange {
    const range = {
        min: readNumberTag(propertyName, tags, "min"),
        max: readNumberTag(propertyName, tags, "max"),
        step: readNumberTag(propertyName, tags, "step"),
    };
    if (range.min >= range.max || range.step <= 0) {
        throw new Error(`${propertyName}: @min must be below @max, and @step above 0`);
    }

    const parsedDefault = defaultValue === "" ? Number.NaN : Number(defaultValue);
    const isDefaultInRange =
        defaultValue === undefined ||
        (parsedDefault >= range.min &&
            parsedDefault <= range.max &&
            isOnStep(parsedDefault, range));
    if (!isDefaultInRange) {
        throw new Error(`${propertyName}: @default ${defaultValue} is off its range`);
    }

    return range;
}

function toApiProperty(
    { property, declaration }: OwnProperty,
    checker: ts.TypeChecker
): ApiProperty {
    const type = checker.getNonNullableType(
        checker.getTypeOfSymbolAtLocation(property, declaration)
    );
    // The checker orders union members by internal type id, not as the source declares them.
    const options = ts.isPropertySignature(declaration)
        ? readDeclaredLiterals(declaration.type, checker)
        : undefined;
    const tags = property.getJsDocTags(checker);
    const defaultValue = readTag(tags, "default");
    const isNumber = (type.flags & ts.TypeFlags.NumberLike) !== 0;
    const hasRangeTag = ["min", "max", "step"].some(
        (name) => readTag(tags, name) !== undefined
    );
    if (!isNumber && hasRangeTag) {
        throw new Error(`${property.name}: @min, @max and @step belong on a number prop`);
    }

    return {
        name: property.name,
        type:
            options === undefined
                ? checker.typeToString(type, undefined, TYPE_FORMAT)
                : options.map((option) => JSON.stringify(option)).join(" | "),
        options,
        range: isNumber ? readRange(property.name, tags, defaultValue) : undefined,
        isOptional: (property.flags & ts.SymbolFlags.Optional) !== 0,
        defaultValue,
        description: ts
            .displayPartsToString(property.getDocumentationComment(checker))
            .replace(/\s*\n\s*/g, " "),
    };
}

/**
 * Reads the public props of an installed component: the properties of its exported
 * `<Name>Props` declared in its own files, so inherited native attributes stay out.
 * Throws when a public prop has no JSDoc, since the docs table would show it blank, and
 * when a number prop has no `@min`, `@max` and `@step`, since the playground needs a range.
 * `options.typeName` reads another exported type instead, such as a nested options object.
 */
export function readApiReference(
    itemName: string,
    { typeName = `${toPascalCase(itemName)}Props`, inputs }: ReadApiReferenceOptions = {}
): ApiProperty[] {
    const entryPath = join(INSTALL_DIRECTORY, "ui", itemName, "index.ts");
    inputs?.addFile(entryPath);
    inputs?.addFile(TSCONFIG_PATH);
    if (!existsSync(entryPath)) {
        throw new Error(
            `${itemName}: installed/ui/${itemName}/index.ts is missing; run bun run install:registry`
        );
    }

    const program = ts.createProgram([entryPath], readCompilerOptions());
    for (const sourceFile of program.getSourceFiles()) {
        const sourcePath = resolve(sourceFile.fileName);
        if (!sourcePath.split(sep).includes("node_modules")) inputs?.addFile(sourcePath);
    }
    const checker = program.getTypeChecker();
    const entry = program.getSourceFile(entryPath);
    const moduleSymbol =
        entry === undefined ? undefined : checker.getSymbolAtLocation(entry);
    const exported = moduleSymbol
        ? checker.getExportsOfModule(moduleSymbol).find((each) => each.name === typeName)
        : undefined;

    if (exported === undefined) {
        throw new Error(`${itemName}: installed/ui/${itemName} exports no ${typeName}`);
    }

    const propsSymbol =
        (exported.flags & ts.SymbolFlags.Alias) !== 0
            ? checker.getAliasedSymbol(exported)
            : exported;
    const properties = readOwnProperties(
        checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(propsSymbol))
    ).map((ownProperty) => toApiProperty(ownProperty, checker));
    const undocumented = properties.filter((property) => property.description === "");

    if (undocumented.length > 0) {
        throw new Error(
            `${typeName}: ${undocumented.map((property) => property.name).join(", ")} ${undocumented.length === 1 ? "has" : "have"} no JSDoc`
        );
    }

    return properties;
}
