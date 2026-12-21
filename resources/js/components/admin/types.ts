import type { RoleOption } from '@/components/access/role-cards'

export type AccountRole = 'admin' | 'member'

export type ProjectRole = 'viewer' | 'member' | 'admin'

export type AdminUser = {
    id: number
    name: string
    email: string
    job_title: string | null
    team: string | null
    role: AccountRole
    avatar_url: string | null
    projects: { id: number; key: string; role: ProjectRole }[]
}

export type AdminProject = {
    id: number
    name: string
    key: string
    color: string
}

export type Account = {
    name: string
    email: string
    password: string
}

export type RoleOptions = {
    userRoles: RoleOption[]
    projectRoles: RoleOption[]
}
