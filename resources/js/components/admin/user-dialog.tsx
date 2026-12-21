import { useForm } from '@inertiajs/react'
import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import UserController from '@/actions/App/Http/Controllers/Admin/UserController'
import RoleCards from '@/components/access/role-cards'
import type { Account, AdminProject, AdminUser, RoleOptions } from '@/components/admin/types'
import { buttonClass } from '@/components/board/menu'
import InputError from '@/components/input-error'
import ProjectIcon from '@/components/project-icon'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = RoleOptions & {
    user: AdminUser | null
    self: boolean
    projects: AdminProject[]
    onClose: () => void
}

const fieldClass =
    'mt-1 block h-10 w-full rounded-md border border-border bg-background px-2.5 text-base font-normal text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0'

const primaryClass = cn(buttonClass, 'border-primary bg-primary text-white hover:bg-primary hover:brightness-110')

export default function UserDialog({ user, self, projects, userRoles, projectRoles, onClose }: Readonly<Props>) {
    const { t } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)
    const [account, setAccount] = useState<Account | null>(null)
    const [copied, setCopied] = useState(false)
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? 'member',
        projects: Object.fromEntries((user?.projects ?? []).map((project) => [project.id, project.role])) as Record<
            number,
            string
        >,
    })
    const access = [{ value: '', label: t('No access'), description: '' }, ...projectRoles]
    const [query, setQuery] = useState('')
    const [initial] = useState(() => new Set((user?.projects ?? []).map((project) => project.id)))
    const [scope, setScope] = useState<'access' | 'all'>(initial.size > 0 ? 'access' : 'all')
    const term = useDebouncedValue(query).trim().toLowerCase()
    const hasAccess = (id: number) => initial.has(id) || Boolean(form.data.projects[id])
    const withAccess = projects.filter((project) => hasAccess(project.id)).length
    const listed = [...projects]
        .sort((first, second) => Number(initial.has(second.id)) - Number(initial.has(first.id)))
        .filter((project) => scope === 'all' || hasAccess(project.id))
        .filter((project) => `${project.name} ${project.key}`.toLowerCase().includes(term))

    useEffect(() => {
        dialog.current?.showModal()
    }, [])

    form.transform((data) => ({
        ...data,
        projects: Object.entries(data.projects)
            .filter(([, role]) => role !== '')
            .map(([id, role]) => ({ id: Number(id), role })),
    }))

    const submit = (event: React.FormEvent) => {
        event.preventDefault()

        if (user) {
            form.submit(UserController.update(user.id), {
                preserveScroll: true,
                onSuccess: () => dialog.current?.close(),
            })

            return
        }

        form.submit(UserController.store(), {
            preserveScroll: true,
            onFlash: (flash) => setAccount((flash.account as Account | undefined) ?? null),
        })
    }

    const copy = async () => {
        if (!account) {
            return
        }

        await navigator.clipboard.writeText(account.password)
        setCopied(true)
    }

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-labelledby="user-dialog-title"
            onClose={onClose}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto max-h-[calc(100svh-24px)] w-[min(680px,calc(100vw-24px))] rounded-[10px] border-0 bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="user-dialog"
        >
            <div className="flex items-center gap-2 px-5 pt-4">
                <h2 id="user-dialog-title" className="text-lg font-semibold">
                    {account ? t('Account created') : user ? t('Edit :name', { name: user.name }) : t('Create account')}
                </h2>
                <button
                    type="button"
                    aria-label={t('Close')}
                    onClick={() => dialog.current?.close()}
                    className="ml-auto size-9 rounded-md text-[22px] text-muted-foreground hover:bg-column"
                >
                    ×
                </button>
            </div>

            {account ? (
                <div className="px-5 pt-2 pb-5">
                    <p className="text-sm text-muted-foreground">
                        {t('Share these details with :name. The password is shown only once.', { name: account.name })}
                    </p>
                    <dl className="my-4 grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                        <div>
                            <dt className="text-xs font-semibold text-muted-foreground">{t('Email')}</dt>
                            <dd>{account.email}</dd>
                        </div>
                        <div>
                            <dt className="text-xs font-semibold text-muted-foreground">{t('Temporary password')}</dt>
                            <dd className="flex items-center gap-2">
                                <code className="font-mono text-[15px]" data-test="temporary-password">
                                    {account.password}
                                </code>
                                <button type="button" onClick={copy} className={cn(buttonClass, 'ml-auto h-8 text-sm')}>
                                    {copied ? t('Copied') : t('Copy')}
                                </button>
                            </dd>
                        </div>
                    </dl>
                    <div className="flex justify-end">
                        <button type="button" onClick={() => dialog.current?.close()} className={primaryClass}>
                            {t('Done')}
                        </button>
                    </div>
                </div>
            ) : (
                <form onSubmit={submit} className="px-5 pt-2 pb-5" noValidate>
                    <div className="mb-4 grid gap-3 sm:grid-cols-2">
                        <label className="block text-[13px] font-medium text-muted-foreground">
                            {t('Full name')}
                            <input
                                required
                                autoFocus
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                className={fieldClass}
                                data-test="user-name"
                            />
                            <InputError message={form.errors.name} />
                        </label>
                        <label className="block text-[13px] font-medium text-muted-foreground">
                            {t('Email')}
                            <input
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(event) => form.setData('email', event.target.value)}
                                className={fieldClass}
                                data-test="user-email"
                            />
                            <InputError message={form.errors.email} />
                        </label>
                    </div>

                    <p className="mb-2 text-[13px] font-medium text-muted-foreground">{t('Role')}</p>
                    <RoleCards
                        name="user-role"
                        label={t('Role')}
                        kind="account"
                        options={userRoles}
                        value={form.data.role}
                        onChange={(role) => form.setData('role', role as AdminUser['role'])}
                        disabled={self}
                        className="mb-4.5"
                    />

                    <p className="mb-2 text-[13px] font-medium text-muted-foreground">{t('Project access')}</p>
                    {form.data.role === 'admin' ? (
                        <p className="rounded-md bg-column px-3 py-2.5 text-sm text-muted-foreground">
                            {t('Administrators have full access to every project.')}
                        </p>
                    ) : (
                        <>
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                <label className="relative flex min-w-50 flex-1 items-center text-muted-foreground">
                                    <Search
                                        aria-hidden="true"
                                        className="pointer-events-none absolute left-2.5 size-4"
                                    />
                                    <input
                                        type="search"
                                        value={query}
                                        onChange={(event) => setQuery(event.target.value)}
                                        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
                                        placeholder={t('Search projects')}
                                        aria-label={t('Search projects')}
                                        className="h-9 w-full rounded-md border border-border bg-background pr-2.5 pl-8 text-sm text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0"
                                        data-test="user-project-search"
                                    />
                                </label>
                                <fieldset className="inline-flex gap-0.5 rounded-md border border-border p-0.5">
                                    <legend className="sr-only">{t('Show projects')}</legend>
                                    {(
                                        [
                                            ['access', t('With access (:count)', { count: withAccess })],
                                            ['all', t('All (:count)', { count: projects.length })],
                                        ] as const
                                    ).map(([value, name]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={scope === value}
                                            onClick={() => setScope(value)}
                                            className="min-h-7.5 rounded border border-transparent px-2.5 text-sm text-foreground hover:bg-column aria-pressed:border-link aria-pressed:bg-link/12 aria-pressed:text-link"
                                            data-test={`user-project-scope-${value}`}
                                        >
                                            {name}
                                        </button>
                                    ))}
                                </fieldset>
                            </div>
                            <div className="max-h-85 overflow-auto rounded-md border border-border">
                                {listed.length === 0 && (
                                    <p className="p-5 text-center text-sm text-muted-foreground">
                                        {term !== ''
                                            ? t('No projects match your search')
                                            : t('No access to any project yet. Choose All to give access.')}
                                    </p>
                                )}
                                {listed.map((project) => (
                                    <div
                                        key={project.id}
                                        className="grid gap-2 border-b border-border px-3 py-2.5 last:border-b-0"
                                    >
                                        <span
                                            className="flex items-center gap-2.5 font-medium"
                                            id={`access-${project.id}`}
                                        >
                                            <ProjectIcon projectKey={project.key} color={project.color} />
                                            {project.name}
                                        </span>
                                        <RoleCards
                                            name={`project-${project.id}`}
                                            label={t('Access to :project', { project: project.name })}
                                            kind="project"
                                            compact
                                            options={access}
                                            value={form.data.projects[project.id] ?? ''}
                                            onChange={(role) =>
                                                form.setData('projects', { ...form.data.projects, [project.id]: role })
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    <div className="mt-5 flex justify-end gap-2">
                        <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
                            {t('Cancel')}
                        </button>
                        <button type="submit" disabled={form.processing} className={primaryClass} data-test="user-save">
                            {user ? t('Save changes') : t('Create account')}
                        </button>
                    </div>
                </form>
            )}
        </dialog>
    )
}
