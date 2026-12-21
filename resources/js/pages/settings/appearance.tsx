import { Head } from '@inertiajs/react'

import Heading from '@/components/heading'
import PalettePicker from '@/components/palette-picker'
import SettingsCard from '@/components/settings-card'
import ThemePicker from '@/components/theme-picker'
import { useBackgroundAnimation } from '@/hooks/use-background-animation'
import { palettes, usePalette } from '@/hooks/use-palette'
import { useTrans } from '@/lib/i18n'
import { edit as editAppearance } from '@/routes/appearance'

export default function Appearance() {
    const { t } = useTrans()
    const { palette } = usePalette()
    const { animated, updateAnimated } = useBackgroundAnimation()
    const current = palettes.find((item) => item.value === palette)

    return (
        <>
            <Head title={t('Appearance settings')} />

            <SettingsCard className="space-y-0">
                <Heading
                    variant="small"
                    title={t('Appearance')}
                    description={t('Choose a theme and an accent palette. Saved on this device.')}
                />

                <h3 className="mt-5 mb-2.5 text-sm font-semibold">{t('Theme')}</h3>
                <ThemePicker />

                <h3 className="mt-5 mb-2.5 flex items-baseline gap-2 text-sm font-semibold">
                    {t('Color palette')}
                    <span className="text-[13px] font-normal text-muted-foreground">
                        · {current && t(current.label)}
                    </span>
                </h3>
                <PalettePicker />

                <h3 className="mt-5 mb-2.5 text-sm font-semibold">{t('Animation')}</h3>
                <div className="flex max-w-140 items-start gap-3">
                    <input
                        id="background-animation"
                        type="checkbox"
                        role="switch"
                        aria-checked={animated}
                        aria-describedby="background-animation-help"
                        checked={animated}
                        onChange={(event) => updateAnimated(event.target.checked)}
                        className="relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-border transition-colors after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform checked:bg-primary checked:after:translate-x-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:transition-none motion-reduce:after:transition-none"
                        data-test="background-animation"
                    />
                    <span>
                        <label htmlFor="background-animation" className="block cursor-pointer text-sm font-semibold">
                            {t('Animated background')}
                        </label>
                        <span id="background-animation-help" className="mt-0.5 block text-[13px] text-muted-foreground">
                            {t('A soft glow in your palette color drifts slowly behind the page.')}{' '}
                            {t('It stays still when your device asks for reduced motion.')}
                        </span>
                    </span>
                </div>
            </SettingsCard>
        </>
    )
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Settings',
            href: editAppearance(),
        },
    ],
}
