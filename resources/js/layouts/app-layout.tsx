import { usePage } from '@inertiajs/react'
import type { ReactNode } from 'react'

import { Breadcrumbs } from '@/components/breadcrumbs'
import UserMenu from '@/components/user-menu'
import { cn } from '@/lib/utils'
import type { Auth, BreadcrumbItem } from '@/types'

type Props = {
    breadcrumbs?: BreadcrumbItem[]
    fill?: boolean
    children: ReactNode
}

export default function AppLayout({ breadcrumbs = [], fill = false, children }: Readonly<Props>) {
    const { auth } = usePage<{ auth: Auth }>().props

    return (
        <div className={cn('flex flex-col bg-background text-[15px]/[1.45]', fill ? 'h-svh' : 'min-h-svh')}>
            <div className="flex items-center gap-2 bg-background px-[max(16px,3vw)] pt-2.5 pb-1.5">
                <Breadcrumbs breadcrumbs={breadcrumbs} />
                <span className="flex-1" />
                <UserMenu user={auth.user} />
            </div>
            <main className={cn('flex-1 px-[max(16px,3vw)] pt-3.5', fill ? 'flex min-h-0 flex-col' : 'pb-6')}>
                {children}
            </main>
        </div>
    )
}
