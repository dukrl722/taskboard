import type { Replacements } from '@/lib/i18n'
import { useTrans } from '@/lib/i18n'

type Rule = {
    label: string
    replace?: Replacements
    passes: (value: string) => boolean
}

const parseRules = (rules: string): Rule[] =>
    rules
        .split(';')
        .map((rule) => rule.trim())
        .flatMap((rule): Rule[] => {
            const [key, value = ''] = rule.split(':').map((part) => part.trim())

            if (key === 'minlength') {
                return [
                    {
                        label: 'At least :count characters',
                        replace: { count: value },
                        passes: (input) => input.length >= Number(value),
                    },
                ]
            }

            if (value === 'lower' && !rules.includes('upper')) {
                return [{ label: 'At least one letter', passes: (input) => /\p{L}/u.test(input) }]
            }

            if (value === 'lower') {
                return [{ label: 'At least one lowercase letter', passes: (input) => /\p{Ll}/u.test(input) }]
            }

            if (value === 'upper') {
                return [{ label: 'At least one uppercase letter', passes: (input) => /\p{Lu}/u.test(input) }]
            }

            if (value === 'digit') {
                return [{ label: 'At least one number', passes: (input) => /\d/.test(input) }]
            }

            if (value === 'special') {
                return [{ label: 'At least one symbol', passes: (input) => /[^\p{L}\d\s]/u.test(input) }]
            }

            return []
        })

export default function PasswordRules({ rules, value }: Readonly<{ rules: string; value: string }>) {
    const { t } = useTrans()

    return (
        <ul className="-mt-1 mb-3.5 grid gap-1 text-xs text-muted-foreground">
            {parseRules(rules).map((rule) => {
                const passes = rule.passes(value)

                return (
                    <li key={rule.label} className={passes ? 'text-success' : undefined}>
                        <span aria-hidden="true" className="inline-block w-4">
                            {passes ? '✓' : '○'}
                        </span>
                        {t(rule.label, rule.replace)}
                    </li>
                )
            })}
        </ul>
    )
}
