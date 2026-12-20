import { Link, usePage } from '@inertiajs/react'
import type { PropsWithChildren } from 'react'

import Heading from '@/components/heading'
import { useCurrentUrl } from '@/hooks/use-current-url'
import { useTrans } from '@/lib/i18n'
import { cn, toUrl } from '@/lib/utils'
import { edit as editAppearance } from '@/routes/appearance'
import { edit } from '@/routes/profile'
import { edit as editSecurity } from '@/routes/security'
import type { NavItem } from '@/types'

const sections: NavItem[] = [
    { title: 'Profile', href: edit(), icon: null },
    { title: 'Appearance', href: editAppearance(), icon: null },
    { title: 'Security', href: editSecurity(), icon: null },
]

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl()
    const { name } = usePage().props
    const { t } = useTrans()

    return (
        <div className="mx-auto max-w-260 pt-2 pb-12">
            <Heading
                title={t('Settings')}
                description={t('Manage your profile and how :name looks for you.', { name: String(name) })}
            />

            <div className="grid items-start gap-7 min-[821px]:grid-cols-[190px_minmax(0,1fr)]">
                <nav
                    aria-label={t('Settings sections')}
                    className="flex gap-0.5 overflow-auto min-[821px]:sticky min-[821px]:top-3 min-[821px]:grid"
                >
                    {sections.map((item) => {
                        const current = isCurrentOrParentUrl(item.href)

                        return (
                            <Link
                                key={toUrl(item.href)}
                                href={item.href}
                                aria-current={current ? 'page' : undefined}
                                className={cn(
                                    'rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-column',
                                    current && 'bg-drop text-link shadow-[inset_3px_0_var(--link)] hover:bg-drop',
                                )}
                            >
                                {t(item.title)}
                            </Link>
                        )
                    })}
                </nav>

                <div className="grid min-w-0 gap-5">{children}</div>
            </div>
        </div>
    )
}
