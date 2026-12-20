import SettingsCard from '@/components/settings-card'
import { useTrans } from '@/lib/i18n'

type Props = {
    description: string
    className?: string
    roles: { label: string; description: string }[]
}

export default function RolesLegend({ description, roles, className }: Readonly<Props>) {
    const { t } = useTrans()

    return (
        <SettingsCard className={className}>
            <header>
                <h2 className="mb-1 text-lg font-semibold">{t('Roles')}</h2>
                <p className="text-[13px] text-muted-foreground">{description}</p>
            </header>
            <dl className="grid gap-2.5 text-sm">
                {roles.map((role) => (
                    <div
                        key={role.label}
                        className="grid grid-cols-[130px_1fr] gap-3 max-[540px]:grid-cols-1 max-[540px]:gap-0.5"
                    >
                        <dt className="font-semibold">{role.label}</dt>
                        <dd className="text-muted-foreground">{role.description}</dd>
                    </div>
                ))}
            </dl>
        </SettingsCard>
    )
}
