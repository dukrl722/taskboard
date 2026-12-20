import type { InertiaLinkProps } from '@inertiajs/react'
import { Link, usePage } from '@inertiajs/react'
import type { ReactNode } from 'react'

import AppLogoIcon from '@/components/app-logo-icon'
import ProjectIcon from '@/components/project-icon'
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
    useSidebar,
} from '@/components/ui/sidebar'
import { useCurrentUrl } from '@/hooks/use-current-url'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index as administration } from '@/routes/admin/users'
import { edit as settings } from '@/routes/profile'
import { index as projects } from '@/routes/projects'
import { show as board } from '@/routes/projects/board'
import type { Auth, SidebarData, SidebarProject } from '@/types'

type Href = NonNullable<InertiaLinkProps['href']>

function Glyph({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <svg
            viewBox="0 0 16 16"
            className="fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
            aria-hidden="true"
        >
            {children}
        </svg>
    )
}

function NavLink({
    href,
    label,
    active,
    icon,
    test,
}: Readonly<{ href: Href; label: string; active: boolean; icon: ReactNode; test: string }>) {
    const { setOpenMobile } = useSidebar()

    return (
        <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={active} tooltip={label}>
                <Link
                    href={href}
                    prefetch
                    aria-current={active ? 'page' : undefined}
                    data-test={test}
                    onClick={() => setOpenMobile(false)}
                >
                    {icon}
                    <span>{label}</span>
                </Link>
            </SidebarMenuButton>
        </SidebarMenuItem>
    )
}

function ProjectList({
    label,
    items,
    current,
    empty,
}: Readonly<{ label: string; items: SidebarProject[]; current: number | null; empty?: string }>) {
    const { setOpenMobile } = useSidebar()

    if (items.length === 0 && !empty) {
        return null
    }

    return (
        <SidebarGroup>
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((project) => (
                    <SidebarMenuItem key={project.id}>
                        <SidebarMenuButton
                            asChild
                            tooltip={project.name}
                            className={cn(
                                'group-data-[collapsible=icon]:p-1.5!',
                                project.id === current && 'bg-sidebar-accent font-semibold',
                            )}
                        >
                            <Link
                                href={board(project.id)}
                                data-test={`sidebar-project-${project.key}`}
                                onClick={() => setOpenMobile(false)}
                            >
                                <ProjectIcon
                                    projectKey={project.key}
                                    color={project.color}
                                    className="size-5 rounded text-[8px]"
                                />
                                <span>{project.name}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
                {items.length === 0 && (
                    <li className="px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">{empty}</li>
                )}
            </SidebarMenu>
        </SidebarGroup>
    )
}

export default function AppSidebar() {
    const { auth, name, sidebar } = usePage<{ auth: Auth; name: string; sidebar: SidebarData }>().props
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl()
    const { t } = useTrans()

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="flex-row items-center gap-2.5 px-3 pt-3.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2">
                <Link
                    href={projects()}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-base font-bold group-data-[collapsible=icon]:hidden"
                >
                    <AppLogoIcon className="size-6.5 shrink-0" />
                    <span className="truncate">{name}</span>
                </Link>
                <SidebarTrigger className="size-8 text-muted-foreground" data-test="sidebar-toggle" />
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarMenu>
                        <NavLink
                            href={projects()}
                            label={t('Projects')}
                            active={isCurrentUrl(projects())}
                            test="sidebar-projects"
                            icon={
                                <Glyph>
                                    <rect x="2" y="2" width="5" height="5" rx="1" />
                                    <rect x="9" y="2" width="5" height="5" rx="1" />
                                    <rect x="2" y="9" width="5" height="5" rx="1" />
                                    <rect x="9" y="9" width="5" height="5" rx="1" />
                                </Glyph>
                            }
                        />
                    </SidebarMenu>
                </SidebarGroup>
                <ProjectList
                    label={t('Starred')}
                    items={sidebar.starred}
                    current={sidebar.current}
                    empty={t('Star a project to keep it here')}
                />
                <ProjectList label={t('Recent')} items={sidebar.recent} current={sidebar.current} />
            </SidebarContent>
            <SidebarFooter className="border-t border-sidebar-border">
                <SidebarMenu>
                    {auth.user.role === 'admin' && (
                        <NavLink
                            href={administration()}
                            label={t('Administration')}
                            active={isCurrentOrParentUrl('/admin')}
                            test="sidebar-administration"
                            icon={
                                <Glyph>
                                    <path d="M8 1.8 13 3.8v3.7c0 3-2.1 5.4-5 6.7-2.9-1.3-5-3.7-5-6.7V3.8z" />
                                    <path d="m5.8 8 1.6 1.6 3-3.1" />
                                </Glyph>
                            }
                        />
                    )}
                    <NavLink
                        href={settings()}
                        label={t('Settings')}
                        active={isCurrentOrParentUrl('/settings')}
                        test="sidebar-settings"
                        icon={
                            <Glyph>
                                <circle cx="8" cy="8" r="2.2" />
                                <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" />
                            </Glyph>
                        }
                    />
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    )
}
