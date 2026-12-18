import { Head, router, usePage } from '@inertiajs/react'
import type { LucideIcon } from 'lucide-react'
import { Clock, Lock, LockOpen, Plus } from 'lucide-react'
import { useState } from 'react'

import ProjectAccessController from '@/actions/App/Http/Controllers/ProjectAccessController'
import ProjectMemberController from '@/actions/App/Http/Controllers/ProjectMemberController'
import type { Candidate } from '@/components/access/add-people-dialog'
import AddPeopleDialog from '@/components/access/add-people-dialog'
import ConfirmDialog from '@/components/access/confirm-dialog'
import type { RoleOption } from '@/components/access/role-cards'
import RolesLegend from '@/components/access/roles-legend'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import SettingsCard from '@/components/settings-card'
import UserAvatar from '@/components/user-avatar'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { show } from '@/routes/projects/access'
import type { Auth } from '@/types'

type Member = {
    id: number
    role: string
    user: Candidate
}

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum'; access: string }
    members: Member[]
    candidates: Candidate[]
    administrators: string[]
    accesses: RoleOption[]
    projectRoles: RoleOption[]
}

const accessIcons: Record<string, LucideIcon> = { open: LockOpen, limited: Clock, private: Lock }

const selectClass =
    'h-8.5 cursor-pointer rounded-md border border-border bg-background px-2 text-sm text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0 disabled:cursor-default disabled:opacity-65 [&>option]:bg-card'

const afterRemoval: Record<string, string> = {
    open: 'They’ll still be able to work in it as a member, because general access is Open.',
    limited: 'They’ll still see it as a viewer, because general access is Limited.',
    private: 'They’ll lose access to it.',
}

export default function Access({
    project,
    members,
    candidates,
    administrators,
    accesses,
    projectRoles,
}: Readonly<Props>) {
    const { auth } = usePage<{ auth: Auth }>().props
    const [adding, setAdding] = useState(false)
    const [removing, setRemoving] = useState<Member | null>(null)
    const [processing, setProcessing] = useState(false)
    const access = accesses.find((option) => option.value === project.access)
    const AccessIcon = accessIcons[project.access] ?? LockOpen
    const roleName = (role: string) => projectRoles.find((option) => option.value === role)?.label ?? role

    const changeAccess = (value: string) =>
        router.put(ProjectAccessController.update(project.id).url, { access: value }, { preserveScroll: true })

    const changeRole = (member: Member, role: string) =>
        router.put(
            ProjectMemberController.update({ project: project.id, membership: member.id }).url,
            { role },
            { preserveScroll: true },
        )

    const remove = () => {
        if (!removing) {
            return
        }

        router.delete(ProjectMemberController.destroy({ project: project.id, membership: removing.id }).url, {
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
            <Head title={`${project.name} access`} />

            <ProjectTabs projectId={project.id} current="Access" canManage />

            <header className="mt-4 mb-4">
                <h1 className="text-[28px]/[1.2] font-semibold">Access</h1>
                <p className="mt-1 text-sm text-muted-foreground">Choose who can see and change {project.name}.</p>
            </header>

            <div className="grid max-w-190 gap-5">
                <SettingsCard>
                    <header>
                        <h2 className="mb-1 text-lg font-semibold">General access</h2>
                        <p className="text-[13px] text-muted-foreground">
                            Applies to everyone in your organization who isn’t added below.
                        </p>
                    </header>
                    <div>
                        <span className="relative flex h-10 max-w-105 items-center gap-2 rounded-md border border-border bg-background px-2.5 after:pointer-events-none after:absolute after:top-3.5 after:right-3.5 after:size-1.5 after:rotate-45 after:border-r-[1.5px] after:border-b-[1.5px] after:border-muted-foreground focus-within:border-link focus-within:shadow-[0_0_0_1px_var(--link)]">
                            <AccessIcon aria-hidden="true" className="size-4 shrink-0" />
                            <select
                                value={project.access}
                                onChange={(event) => changeAccess(event.target.value)}
                                aria-label="General access"
                                className="h-full flex-1 cursor-pointer appearance-none bg-transparent pr-5 text-sm font-medium outline-0 [&>option]:bg-card"
                                data-test="general-access"
                            >
                                {accesses.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </span>
                        <p className="mt-2 text-[13px] text-muted-foreground">{access?.description}</p>
                    </div>
                </SettingsCard>

                <SettingsCard>
                    <div className="flex flex-wrap items-start gap-3">
                        <header className="flex-1">
                            <h2 className="mb-1 text-lg font-semibold">People</h2>
                            <p className="text-[13px] text-muted-foreground">
                                {members.length === 0
                                    ? 'No one has been added to this project yet.'
                                    : `${members.length} ${members.length === 1 ? 'person has' : 'people have'} their own role in this project.`}
                            </p>
                        </header>
                        <button
                            type="button"
                            onClick={() => setAdding(true)}
                            className={cn(
                                buttonClass,
                                'h-8 border-primary bg-primary text-sm text-white hover:bg-primary hover:brightness-110',
                            )}
                            data-test="add-people"
                        >
                            <Plus aria-hidden="true" className="size-4" />
                            Add people
                        </button>
                    </div>

                    {members.length > 0 && (
                        <div>
                            {members.map((member) => {
                                const self = member.user.id === auth.user.id && auth.user.role !== 'admin'

                                return (
                                    <div
                                        key={member.id}
                                        className="flex flex-wrap items-center gap-2.5 border-b border-border py-2.5 last:border-b-0"
                                        data-test={`member-${member.user.id}`}
                                    >
                                        <UserAvatar user={member.user} />
                                        <span className="min-w-0 flex-1 text-sm">
                                            <b className="block truncate">{member.user.name}</b>
                                            <small className="block truncate text-xs text-muted-foreground">
                                                {[member.user.email, member.user.job_title].filter(Boolean).join(' · ')}
                                            </small>
                                        </span>
                                        <select
                                            value={member.role}
                                            disabled={self}
                                            title={self ? 'Ask another admin to change your role' : undefined}
                                            onChange={(event) => changeRole(member, event.target.value)}
                                            aria-label={`Role of ${member.user.name}`}
                                            className={selectClass}
                                            data-test={`member-role-${member.user.id}`}
                                        >
                                            {[...projectRoles].reverse().map((role) => (
                                                <option key={role.value} value={role.value}>
                                                    {role.label}
                                                </option>
                                            ))}
                                        </select>
                                        {!self && (
                                            <button
                                                type="button"
                                                onClick={() => setRemoving(member)}
                                                aria-label={`Remove ${member.user.name} from ${project.name}`}
                                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                                data-test={`remove-member-${member.user.id}`}
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    {administrators.length > 0 && (
                        <p className="rounded-md bg-column px-3 py-2.5 text-sm text-muted-foreground">
                            Administrators always have full access: {administrators.join(', ')}.
                        </p>
                    )}
                </SettingsCard>

                <RolesLegend description="What each role can do in this project." roles={[...projectRoles].reverse()} />
            </div>

            {adding && (
                <AddPeopleDialog
                    projectId={project.id}
                    projectName={project.name}
                    candidates={candidates}
                    roles={projectRoles}
                    onClose={() => setAdding(false)}
                />
            )}

            {removing && (
                <ConfirmDialog
                    title={`Remove ${removing.user.name} from ${project.name}?`}
                    message={`${removing.user.name} will lose the ${roleName(removing.role).toLowerCase()} role in ${project.name}. ${afterRemoval[project.access] ?? ''} You can add them again at any time.`}
                    confirmLabel="Remove from project"
                    processing={processing}
                    onConfirm={remove}
                    onClose={() => setRemoving(null)}
                />
            )}
        </>
    )
}

Access.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: show(props.project.id) },
    ],
})
