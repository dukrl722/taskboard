import { Head, router, usePage } from '@inertiajs/react'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'

import UserController from '@/actions/App/Http/Controllers/Admin/UserController'
import UserRoleController from '@/actions/App/Http/Controllers/Admin/UserRoleController'
import ConfirmDialog from '@/components/access/confirm-dialog'
import RoleSelect from '@/components/access/role-select'
import RolesLegend from '@/components/access/roles-legend'
import ProjectAccessSummary from '@/components/admin/project-access-summary'
import type { AdminProject, AdminUser, RoleOptions } from '@/components/admin/types'
import UserDialog from '@/components/admin/user-dialog'
import { buttonClass } from '@/components/board/menu'
import type { Paginated } from '@/components/pagination'
import Pagination from '@/components/pagination'
import UserAvatar from '@/components/user-avatar'
import { cn } from '@/lib/utils'
import { index } from '@/routes/admin/users'
import { index as projectsIndex } from '@/routes/projects'
import type { Auth } from '@/types'

type Props = RoleOptions & {
    users: Paginated<AdminUser>
    search: string
    projects: AdminProject[]
}

const columns =
    'grid grid-cols-[minmax(220px,2fr)_150px_minmax(160px,2fr)_200px] items-center gap-3 px-3.5 max-[860px]:grid-cols-[minmax(0,1fr)_auto]'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export default function Users({ users, search, projects, userRoles, projectRoles }: Readonly<Props>) {
    const { auth } = usePage<{ auth: Auth }>().props
    const [query, setQuery] = useState(search)
    const [editing, setEditing] = useState<AdminUser | 'new' | null>(null)
    const [removing, setRemoving] = useState<AdminUser | null>(null)
    const [processing, setProcessing] = useState(false)
    const visible = users.data

    useEffect(() => {
        const term = query.trim()

        if (term === search) {
            return
        }

        const timer = setTimeout(
            () =>
                router.get(index.url(), term === '' ? {} : { search: term }, {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                }),
            300,
        )

        return () => clearTimeout(timer)
    }, [query, search])

    const changeRole = (user: AdminUser, role: string) =>
        router.put(UserRoleController.update(user.id).url, { role }, { preserveScroll: true })

    const remove = () => {
        if (!removing) {
            return
        }

        router.delete(UserController.destroy(removing.id).url, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false)
                setRemoving(null)
            },
        })
    }

    return (
        <>
            <Head title="Administration" />

            <div className="mt-1 mb-3.5 flex flex-wrap items-center gap-3">
                <div>
                    <h1 className="text-[28px]/[1.1] font-semibold">Administration</h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                        Create accounts and decide what each person can do.
                    </p>
                </div>
                <span className="flex-1" />
                <button
                    type="button"
                    onClick={() => setEditing('new')}
                    className={cn(
                        buttonClass,
                        'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                    )}
                    data-test="create-account"
                >
                    Create account
                </button>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-3">
                <label className="relative flex items-center text-muted-foreground">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 size-4" />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search people"
                        aria-label="Search people"
                        data-test="people-search"
                        className="h-9.5 w-65 rounded-md border border-border bg-background pr-2.5 pl-8 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0 max-[600px]:w-full"
                    />
                </label>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-card">
                <table aria-label="People" className="block w-full text-left">
                    <thead className="block">
                        <tr
                            className={`${columns} min-h-9.5 border-b border-border bg-column text-[13px] font-semibold text-muted-foreground max-[860px]:hidden`}
                        >
                            <th scope="col" className="font-semibold">
                                Name
                            </th>
                            <th scope="col" className="font-semibold">
                                Role
                            </th>
                            <th scope="col" className="font-semibold">
                                Project access
                            </th>
                            <th scope="col" className="font-semibold">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="block">
                        {visible.map((user) => {
                            const self = user.id === auth.user.id

                            return (
                                <tr
                                    key={user.id}
                                    className={`${columns} min-h-15 border-b border-border py-2 text-sm last:border-b-0`}
                                    data-test={`user-${user.id}`}
                                >
                                    <td className="flex min-w-0 items-center gap-2.5">
                                        <UserAvatar user={user} />
                                        <span className="min-w-0">
                                            <b className="block truncate">
                                                {user.name}
                                                {self && (
                                                    <span className="font-normal text-muted-foreground"> (you)</span>
                                                )}
                                            </b>
                                            <small className="block truncate text-xs text-muted-foreground">
                                                {[user.email, user.job_title].filter(Boolean).join(' · ')}
                                            </small>
                                        </span>
                                    </td>
                                    <td className="max-[860px]:hidden">
                                        <RoleSelect
                                            value={user.role}
                                            options={userRoles}
                                            disabled={self}
                                            title={self ? 'You can’t change your own role' : undefined}
                                            onChange={(role) => changeRole(user, role)}
                                            aria-label={`Role of ${user.name}`}
                                            className="-ml-2.5"
                                            data-test={`user-role-${user.id}`}
                                        />
                                    </td>
                                    <td className="max-[860px]:hidden">
                                        {user.role === 'admin' ? (
                                            <span className="text-muted-foreground">All projects</span>
                                        ) : (
                                            <ProjectAccessSummary
                                                projects={user.projects}
                                                roles={projectRoles}
                                                onMore={() => setEditing(user)}
                                            />
                                        )}
                                    </td>
                                    <td className="flex justify-end gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setEditing(user)}
                                            className={cn(buttonClass, 'h-8 text-sm whitespace-nowrap')}
                                            data-test={`edit-user-${user.id}`}
                                        >
                                            Edit access
                                        </button>
                                        {!self && (
                                            <button
                                                type="button"
                                                onClick={() => setRemoving(user)}
                                                aria-label={`Remove ${user.name}`}
                                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                                data-test={`remove-user-${user.id}`}
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>

                {visible.length > 0 && (
                    <div className="border-t border-border">
                        <Pagination page={users} noun={['person', 'people']} />
                    </div>
                )}

                {visible.length === 0 && (
                    <p className="p-7 text-center text-muted-foreground">No people match your search</p>
                )}
            </div>

            <RolesLegend
                className="mt-5"
                description="Administrators work across the whole organization. The other roles are given per project, on each project's Access tab or here with Edit access."
                roles={[...userRoles.filter((role) => role.value === 'admin'), ...[...projectRoles].reverse()]}
            />

            {editing && (
                <UserDialog
                    user={editing === 'new' ? null : editing}
                    self={editing !== 'new' && editing.id === auth.user.id}
                    projects={projects}
                    userRoles={userRoles}
                    projectRoles={projectRoles}
                    onClose={() => setEditing(null)}
                />
            )}

            {removing && (
                <ConfirmDialog
                    title={`Remove ${removing.name}?`}
                    message={`${removing.name} (${removing.email}) will no longer be able to log in${removing.projects.length > 0 ? ` and will be removed from ${plural(removing.projects.length, 'project', 'projects')}` : ''}. Items and comments they worked on stay. This can’t be undone.`}
                    confirmLabel="Remove account"
                    processing={processing}
                    onConfirm={remove}
                    onClose={() => setRemoving(null)}
                />
            )}
        </>
    )
}

Users.layout = {
    breadcrumbs: [
        { title: 'Projects', href: projectsIndex() },
        { title: 'Administration', href: index() },
    ],
}
