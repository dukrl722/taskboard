import type { InertiaLinkProps } from '@inertiajs/react'
import type { LucideIcon } from 'lucide-react'

export type BreadcrumbItem = {
    title: string
    href: NonNullable<InertiaLinkProps['href']>
}

export type NavItem = {
    title: string
    href: NonNullable<InertiaLinkProps['href']>
    icon?: LucideIcon | null
    isActive?: boolean
}

export type SidebarProject = {
    id: number
    name: string
    key: string
    color: string
}

export type SidebarData = {
    starred: SidebarProject[]
    recent: SidebarProject[]
    project: (SidebarProject & { template: 'kanban' | 'scrum'; can: { manage: boolean } }) | null
}
