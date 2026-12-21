import { usePage } from '@inertiajs/react'
import type { ReactNode } from 'react'

import AnimatedBackground from '@/components/animated-background'
import AppSidebar from '@/components/app-sidebar'
import { Breadcrumbs } from '@/components/breadcrumbs'
import NotificationBell from '@/components/notification-bell'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import UserMenu from '@/components/user-menu'
import { cn } from '@/lib/utils'
import type { Auth, BreadcrumbItem } from '@/types'

type Props = {
    breadcrumbs?: BreadcrumbItem[]
    fill?: boolean
    children: ReactNode
}

export default function AppLayout({ breadcrumbs = [], fill = false, children }: Readonly<Props>) {
    const { auth, sidebarOpen } = usePage<{ auth: Auth; sidebarOpen: boolean }>().props

    return (
        <SidebarProvider defaultOpen={sidebarOpen}>
            <AppSidebar />
            <div
                className={cn('isolate flex min-w-0 flex-1 flex-col text-[15px]/[1.45]', fill ? 'h-svh' : 'min-h-svh')}
            >
                <AnimatedBackground />
                <div className="flex items-center gap-2 px-[max(16px,3vw)] pt-2.5 pb-1.5">
                    <SidebarTrigger className="size-9 md:hidden" />
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                    <span className="flex-1" />
                    <NotificationBell userId={auth.user.id} />
                    <UserMenu user={auth.user} />
                </div>
                <main className={cn('flex-1 px-[max(16px,3vw)] pt-3.5', fill ? 'flex min-h-0 flex-col' : 'pb-6')}>
                    {children}
                </main>
            </div>
        </SidebarProvider>
    )
}
