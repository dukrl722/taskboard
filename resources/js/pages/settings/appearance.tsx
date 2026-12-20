import { Head } from '@inertiajs/react'

import Heading from '@/components/heading'
import PalettePicker from '@/components/palette-picker'
import SettingsCard from '@/components/settings-card'
import ThemePicker from '@/components/theme-picker'
import { palettes, usePalette } from '@/hooks/use-palette'
import { useTrans } from '@/lib/i18n'
import { edit as editAppearance } from '@/routes/appearance'

export default function Appearance() {
    const { t } = useTrans()
    const { palette } = usePalette()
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
