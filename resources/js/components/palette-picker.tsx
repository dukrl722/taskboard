import { palettes, usePalette } from '@/hooks/use-palette'
import { useTrans } from '@/lib/i18n'

export default function PalettePicker() {
    const { t } = useTrans()
    const { palette, updatePalette } = usePalette()

    return (
        <fieldset className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5">
            <legend className="sr-only">{t('Color palette')}</legend>
            {palettes.map((item) => (
                <label
                    key={item.value}
                    data-test={`palette-${item.value}`}
                    className="grid cursor-pointer justify-items-center gap-1.5 rounded-lg border-2 border-border px-1.5 pt-2 pb-1.5 text-xs font-medium hover:border-muted-foreground has-checked:border-link has-checked:shadow-[0_0_0_1px_var(--link)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link"
                >
                    <input
                        type="radio"
                        name="palette"
                        value={item.value}
                        checked={palette === item.value}
                        onChange={() => updatePalette(item.value)}
                        className="sr-only"
                    />
                    <span
                        aria-hidden="true"
                        className="flex h-8.5 w-full items-center justify-center gap-1 rounded-[5px]"
                        style={{ background: item.surface }}
                    >
                        <i className="size-3.5 rounded-full" style={{ background: item.primary }} />
                        <i className="size-3.5 rounded-full opacity-55" style={{ background: item.primary }} />
                    </span>
                    {t(item.label)}
                </label>
            ))}
        </fieldset>
    )
}
