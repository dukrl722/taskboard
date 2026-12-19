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
import { cn } from '@/lib/utils'
import { index as administration } from '@/routes/admin/users'
import { edit as settings } from '@/routes/profile'
import { index as projects } from '@/routes/projects'
import { show as access } from '@/routes/projects/access'
import { show as backlog } from '@/routes/projects/backlog'
import { show as board } from '@/routes/projects/board'
import { show as integration } from '@/routes/projects/integration'
import { index as releases } from '@/routes/projects/releases'
import type { Auth, SidebarData, SidebarProject } from '@/types'

type Href = NonNullable<InertiaLinkProps['href']>

const views = [
    {
        name: 'Board',
        route: board,
        manager: false,
        icon: (
            <>
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                <path d="M6 2.5v11M10 2.5v11" />
            </>
        ),
    },
    {
        name: 'Backlog',
        route: backlog,
        manager: false,
        icon: (
            <>
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                <path d="M2 6.5h12M2 10h12" />
            </>
        ),
    },
    {
        name: 'Releases',
        route: releases,
        manager: false,
        icon: (
            <>
                <path d="M2 6h12v7.5H2z" />
                <path d="M2 6l2-3.5h8L14 6M6.5 9h3" />
            </>
        ),
    },
    {
        name: 'Integrations',
        route: integration,
        manager: true,
        icon: (
            <>
                <circle cx="4.5" cy="3.5" r="1.5" />
                <circle cx="4.5" cy="12.5" r="1.5" />
                <circle cx="11.5" cy="6" r="1.5" />
                <path d="M4.5 5v6M11.5 7.5c0 2.5-2 3-7 3.5" />
            </>
        ),
    },
    {
        name: 'Access',
        route: access,
        manager: true,
        icon: (
            <>
                <circle cx="6" cy="5.5" r="2.5" />
                <path d="M1.5 13.5c.6-2.4 2.3-3.5 4.5-3.5s3.9 1.1 4.5 3.5M11 3.2a2.4 2.4 0 0 1 0 4.6M12.5 10.3c1.1.5 1.8 1.5 2 3.2" />
            </>
        ),
    },
]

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
}: Readonly<{ label: string; items: SidebarProject[]; current?: number; empty?: string }>) {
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
    const project = sidebar.project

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
                            label="Projects"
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
                    label="Starred"
                    items={sidebar.starred}
                    current={project?.id}
                    empty="Star a project to keep it here"
                />
                <ProjectList label="Recent" items={sidebar.recent} current={project?.id} />
                {project && (
                    <SidebarGroup className="border-t border-sidebar-border pt-3">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <div
                                    className="flex items-center gap-2.5 px-2 pb-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                                    title={project.name}
                                >
                                    <ProjectIcon projectKey={project.key} color={project.color} className="size-7.5" />
                                    <span className="grid min-w-0 group-data-[collapsible=icon]:hidden">
                                        <b className="truncate text-sm">{project.name}</b>
                                        <small className="text-xs text-muted-foreground">
                                            {project.template === 'kanban' ? 'Kanban' : 'Scrum'} project
                                        </small>
                                    </span>
                                </div>
                            </SidebarMenuItem>
                            {views
                                .filter((view) => project.can.manage || !view.manager)
                                .map((view) => (
                                    <NavLink
                                        key={view.name}
                                        href={view.route(project.id)}
                                        label={view.name}
                                        active={isCurrentUrl(view.route(project.id))}
                                        test={`tab-${view.name.toLowerCase()}`}
                                        icon={<Glyph>{view.icon}</Glyph>}
                                    />
                                ))}
                        </SidebarMenu>
                    </SidebarGroup>
                )}
            </SidebarContent>
            <SidebarFooter className="border-t border-sidebar-border">
                <SidebarMenu>
                    {auth.user.role === 'admin' && (
                        <NavLink
                            href={administration()}
                            label="Administration"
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
                        label="Settings"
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
