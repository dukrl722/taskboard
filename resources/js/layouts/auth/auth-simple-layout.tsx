import { Link, usePage } from '@inertiajs/react'

import AppLogoIcon from '@/components/app-logo-icon'
import { useTrans } from '@/lib/i18n'
import { home } from '@/routes'
import type { AuthLayoutProps } from '@/types'

export default function AuthSimpleLayout({ children, title, description }: Readonly<AuthLayoutProps>) {
    const { name } = usePage().props
    const { t } = useTrans()

    return (
        <div className="relative isolate flex min-h-svh items-center justify-center overflow-auto bg-background px-4 py-8">
            <div aria-hidden="true" className="auth-glow">
                <b />
                <i />
                <i />
                <i />
            </div>
            <div className="relative z-10 w-full max-w-100 rounded-lg border border-border bg-header/82 px-10 pt-8 pb-6 shadow-[0_12px_40px_rgb(0_0_0/0.18)] backdrop-blur-[14px]">
                <Link href={home()} className="mb-5.5 flex items-center justify-center gap-2.5 text-[22px] font-bold">
                    <AppLogoIcon className="size-7.5" />
                    {name}
                </Link>
                <h1 className="mb-5 text-center text-base font-semibold">{title && t(title)}</h1>
                {description && (
                    <p className="-mt-2 mb-5 text-center text-sm/[1.45] text-muted-foreground">{t(description)}</p>
                )}
                {children}
            </div>
        </div>
    )
}
