import { Head, router, usePage } from '@inertiajs/react'
import type { LucideIcon } from 'lucide-react'
import { ChevronDown, Clock, Lock, LockOpen, Plus } from 'lucide-react'
import { useState } from 'react'

import ProjectAccessController from '@/actions/App/Http/Controllers/ProjectAccessController'
import ProjectMemberController from '@/actions/App/Http/Controllers/ProjectMemberController'
import type { Candidate } from '@/components/access/add-people-dialog'
import AddPeopleDialog from '@/components/access/add-people-dialog'
import ConfirmDialog from '@/components/access/confirm-dialog'
import type { RoleOption } from '@/components/access/role-cards'
import RoleSelect from '@/components/access/role-select'
import RolesLegend from '@/components/access/roles-legend'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import SettingsCard from '@/components/settings-card'
import UserAvatar from '@/components/user-avatar'
import { useTrans } from '@/lib/i18n'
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
    const { t, choice } = useTrans()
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
            <Head title={t(':name access', { name: project.name })} />

            <ProjectTabs projectId={project.id} current="Access" canManage />

            <header className="mt-4 mb-4">
                <h1 className="text-[28px]/[1.2] font-semibold">{t('Access')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('Choose who can see and change :name.', { name: project.name })}
                </p>
            </header>

            <div className="grid max-w-190 gap-5">
                <SettingsCard>
                    <header>
                        <h2 className="mb-1 text-lg font-semibold">{t('General access')}</h2>
                        <p className="text-[13px] text-muted-foreground">
                            {t('Applies to everyone in your organization who isn’t added below.')}
                        </p>
                    </header>
                    <div>
                        <span className="relative flex h-10 max-w-105 items-center gap-2 rounded-md border border-border bg-background px-2.5 focus-within:border-link focus-within:shadow-[0_0_0_1px_var(--link)] hover:bg-column">
                            <AccessIcon aria-hidden="true" className="size-4 shrink-0" />
                            <select
                                value={project.access}
                                onChange={(event) => changeAccess(event.target.value)}
                                aria-label={t('General access')}
                                className="h-full min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent pr-6 text-sm font-medium outline-0 [&>option]:bg-card [&>option]:font-normal"
                                data-test="general-access"
                            >
                                {accesses.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
                            />
                        </span>
                        <p className="mt-2 text-[13px] text-muted-foreground">{access?.description}</p>
                    </div>
                </SettingsCard>

                <SettingsCard>
                    <div className="flex flex-wrap items-start gap-3">
                        <header className="flex-1">
                            <h2 className="mb-1 text-lg font-semibold">{t('People')}</h2>
                            <p className="text-[13px] text-muted-foreground">
                                {members.length === 0
                                    ? t('No one has been added to this project yet.')
                                    : choice(
                                          ':count person has their own role in this project.',
                                          ':count people have their own role in this project.',
                                          members.length,
                                      )}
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
                            {t('Add people')}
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
                                        <RoleSelect
                                            value={member.role}
                                            options={[...projectRoles].reverse()}
                                            disabled={self}
                                            title={self ? t('Ask another admin to change your role') : undefined}
                                            onChange={(role) => changeRole(member, role)}
                                            aria-label={t('Role of :name', { name: member.user.name })}
                                            data-test={`member-role-${member.user.id}`}
                                        />
                                        {!self && (
                                            <button
                                                type="button"
                                                onClick={() => setRemoving(member)}
                                                aria-label={t('Remove :name from :project', {
                                                    name: member.user.name,
                                                    project: project.name,
                                                })}
                                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                                data-test={`remove-member-${member.user.id}`}
                                            >
                                                {t('Remove')}
                                            </button>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    {administrators.length > 0 && (
                        <p className="rounded-md bg-column px-3 py-2.5 text-sm text-muted-foreground">
                            {t('Administrators always have full access: :names.', { names: administrators.join(', ') })}
                        </p>
                    )}
                </SettingsCard>

                <RolesLegend
                    description={t('What each role can do in this project.')}
                    roles={[...projectRoles].reverse()}
                />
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
                    title={t('Remove :name from :project?', { name: removing.user.name, project: project.name })}
                    message={`${t(':name will lose the :role role in :project.', { name: removing.user.name, role: roleName(removing.role).toLowerCase(), project: project.name })} ${afterRemoval[project.access] ? t(afterRemoval[project.access]) : ''} ${t('You can add them again at any time.')}`}
                    confirmLabel={t('Remove from project')}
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
