import { Head } from '@inertiajs/react'

import Heading from '@/components/heading'
import PalettePicker from '@/components/palette-picker'
import SettingsCard from '@/components/settings-card'
import ThemePicker from '@/components/theme-picker'
import { palettes, usePalette } from '@/hooks/use-palette'
import { edit as editAppearance } from '@/routes/appearance'

export default function Appearance() {
    const { palette } = usePalette()
    const current = palettes.find((item) => item.value === palette)

    return (
        <>
            <Head title="Appearance settings" />

            <SettingsCard className="space-y-0">
                <Heading
                    variant="small"
                    title="Appearance"
                    description="Choose a theme and an accent palette. Saved on this device."
                />

                <h3 className="mt-5 mb-2.5 text-sm font-semibold">Theme</h3>
                <ThemePicker />

                <h3 className="mt-5 mb-2.5 flex items-baseline gap-2 text-sm font-semibold">
                    Color palette
                    <span className="text-[13px] font-normal text-muted-foreground">· {current?.label}</span>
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
