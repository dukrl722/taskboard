import { usePage } from '@inertiajs/react'

export type Replacements = Record<string, string | number>

type Shared = { locale?: string; translations?: Record<string, string> }

const intlLocales: Record<string, string> = { en: 'en-US', pt_BR: 'pt-BR', es: 'es' }

export function translate(lines: Record<string, string>, key: string, replace: Replacements = {}): string {
    return Object.entries(replace)
        .toSorted(([first], [second]) => second.length - first.length)
        .reduce((line, [name, value]) => line.replaceAll(`:${name}`, String(value)), lines[key] ?? key)
}

export function useTrans() {
    const { locale = 'en', translations = {} } = usePage<Shared>().props
    const intl = intlLocales[locale] ?? 'en-US'

    return {
        locale,
        intl,
        t: (key: string, replace?: Replacements): string => translate(translations, key, replace),
        choice: (one: string, many: string, count: number, replace: Replacements = {}): string =>
            translate(translations, count === 1 ? one : many, { count, ...replace }),
        date: (value: Date | string, options: Intl.DateTimeFormatOptions): string => {
            const parsed =
                typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
                    ? new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)))
                    : new Date(value)

            return parsed.toLocaleDateString(intl, options)
        },
    }
}
