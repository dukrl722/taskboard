import type { Appearance } from '@/hooks/use-appearance'
import { useAppearance } from '@/hooks/use-appearance'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const themes: { value: Appearance; label: string; preview: string; block: string }[] = [
    { value: 'light', label: 'Light', preview: 'bg-[#f4f6fa]', block: 'bg-[#e3e8f0]' },
    { value: 'dark', label: 'Dark', preview: 'bg-[#121826]', block: 'bg-[#1f2840]' },
    {
        value: 'system',
        label: 'Match system',
        preview: 'bg-[linear-gradient(135deg,#f4f6fa_50%,#121826_50%)]',
        block: 'bg-[rgb(127_127_127/0.18)]',
    },
]

export default function ThemePicker() {
    const { t } = useTrans()
    const { appearance, updateAppearance } = useAppearance()

    return (
        <fieldset className="grid grid-cols-[repeat(3,minmax(0,180px))] gap-3">
            <legend className="sr-only">{t('Theme')}</legend>
            {themes.map((theme) => (
                <label
                    key={theme.value}
                    data-test={`theme-${theme.value}`}
                    className="group grid cursor-pointer gap-2 text-center text-[13px] font-medium"
                >
                    <input
                        type="radio"
                        name="theme"
                        value={theme.value}
                        checked={appearance === theme.value}
                        onChange={() => updateAppearance(theme.value)}
                        className="peer sr-only"
                    />
                    <span
                        aria-hidden="true"
                        className={cn(
                            'block h-23 overflow-hidden rounded-lg border-2 border-border p-2.5 group-hover:border-muted-foreground peer-checked:border-link peer-checked:shadow-[0_0_0_1px_var(--link)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link',
                            theme.preview,
                        )}
                    >
                        <span className="grid h-full grid-cols-3 gap-1.5">
                            {['first', 'second', 'third'].map((column) => (
                                <i key={column} className={cn('relative rounded-sm', theme.block)}>
                                    <i className="absolute top-2 left-1.5 h-1.5 w-1/2 bg-primary" />
                                </i>
                            ))}
                        </span>
                    </span>
                    {t(theme.label)}
                </label>
            ))}
        </fieldset>
    )
}
