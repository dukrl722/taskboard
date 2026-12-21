import { Head, router, useForm } from '@inertiajs/react'
import { ExternalLink, GitBranch, GitMerge, GitPullRequest, GitPullRequestClosed, Link2 } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'

import CodeHostAuthorizationController from '@/actions/App/Http/Controllers/CodeHostAuthorizationController'
import CodeHostConnectionController from '@/actions/App/Http/Controllers/CodeHostConnectionController'
import RepositoryController from '@/actions/App/Http/Controllers/RepositoryController'
import ConfirmDialog from '@/components/access/confirm-dialog'
import { ago } from '@/components/board/dates'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import type { CodeHostOption, CodeHostValue } from '@/components/code-host/code-host-logo'
import CodeHostLogo, { pullRequestTerms } from '@/components/code-host/code-host-logo'
import InputError from '@/components/input-error'
import NativeSelect from '@/components/native-select'
import SettingsCard from '@/components/settings-card'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { show } from '@/routes/projects/board'

type Connection = {
    provider: CodeHostValue
    server: string
    account: string
    connected_at: string | null
    opened_column_id: number | null
    merged_column_id: number | null
}

type LinkedRepository = { id: number; full_name: string; url: string }

type Update = {
    key: string
    kind: 'open' | 'draft' | 'merged' | 'declined' | 'branch'
    title: string
    number: number
    repository: string
    at: string | null
}

type Props = {
    project: { id: number; name: string; key: string }
    codeHosts: CodeHostOption[]
    connection: Connection | null
    repositories: LinkedRepository[]
    available?: string[]
    columns: { id: number; name: string }[]
    updates: Update[]
}

const primaryClass = 'border-primary bg-primary text-white hover:bg-primary hover:brightness-110'

const inputClass =
    'h-9.5 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0 [&>option]:bg-card'

const updateIcons = {
    open: GitPullRequest,
    draft: GitPullRequest,
    merged: GitMerge,
    declined: GitPullRequestClosed,
    branch: GitBranch,
}

const updateColors = {
    open: 'text-green-600',
    draft: 'text-muted-foreground',
    merged: 'text-purple-600',
    declined: 'text-destructive',
    branch: 'text-muted-foreground',
}

export default function Integration({
    project,
    codeHosts,
    connection,
    repositories,
    available,
    columns,
    updates,
}: Readonly<Props>) {
    const trans = useTrans()
    const { t, choice } = trans
    const [disconnecting, setDisconnecting] = useState(false)
    const [processing, setProcessing] = useState(false)
    const terms = pullRequestTerms(connection?.provider)
    const current = codeHosts.find((codeHost) => codeHost.value === connection?.provider)
    const form = useForm({ repository: '' })

    const connect = (codeHost: CodeHostValue) =>
        router.post(CodeHostAuthorizationController.store(project.id).url, { code_host: codeHost })

    const disconnect = () =>
        router.delete(CodeHostConnectionController.destroy(project.id).url, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false)
                setDisconnecting(false)
            },
        })

    const changeAutomation = (field: 'opened_column_id' | 'merged_column_id', value: string) => {
        if (!connection) {
            return
        }

        router.put(
            CodeHostConnectionController.update(project.id).url,
            {
                opened_column_id: connection.opened_column_id,
                merged_column_id: connection.merged_column_id,
                [field]: value === '' ? null : Number(value),
            },
            { preserveScroll: true },
        )
    }

    const link = (event: FormEvent) => {
        event.preventDefault()
        form.post(RepositoryController.store(project.id).url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        })
    }

    const unlink = (repository: LinkedRepository) =>
        router.delete(RepositoryController.destroy({ project: project.id, repository: repository.id }).url, {
            preserveScroll: true,
        })

    return (
        <>
            <Head title={t(':name integrations', { name: project.name })} />

            <ProjectTabs projectId={project.id} current="Integrations" canManage />

            <header className="mt-4 mb-4">
                <h1 className="text-[28px]/[1.2] font-semibold">{t('Integrations')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('Follow branches, :requests and checks of :project without leaving the board.', {
                        requests: `${terms.name}s`,
                        project: project.name,
                    })}
                </p>
            </header>

            <div className="grid max-w-190 gap-5">
                <SettingsCard>
                    <header>
                        <h2 className="mb-1 text-lg font-semibold">{t('Code host')}</h2>
                        <p className="text-[13px] text-muted-foreground">
                            {connection
                                ? t('Branches, commits and reviews are recorded as they happen.')
                                : t('Connect the place where the code of this project lives.')}
                        </p>
                    </header>

                    {connection && current ? (
                        <div
                            className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3.5"
                            data-test="code-host-connected"
                        >
                            <CodeHostLogo codeHost={connection.provider} />
                            <span className="min-w-0 flex-1 text-sm">
                                <b className="block">{current.label}</b>
                                <small className="block truncate text-xs text-muted-foreground">
                                    {t('Connected as @:account on :server', {
                                        account: connection.account,
                                        server: connection.server,
                                    })}
                                    {connection.connected_at && ` · ${ago(connection.connected_at, trans)}`}
                                </small>
                            </span>
                            <button
                                type="button"
                                onClick={() => setDisconnecting(true)}
                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                data-test="disconnect-code-host"
                            >
                                {t('Disconnect')}
                            </button>
                        </div>
                    ) : (
                        <div className="grid gap-3 sm:grid-cols-3">
                            {codeHosts.map((codeHost) => (
                                <div
                                    key={codeHost.value}
                                    className="flex flex-col gap-2.5 rounded-lg border border-border p-3.5"
                                    data-test={`code-host-${codeHost.value}`}
                                >
                                    <CodeHostLogo codeHost={codeHost.value} />
                                    <span className="text-sm">
                                        <b className="block">{codeHost.label}</b>
                                        <small className="block text-xs text-muted-foreground">
                                            {codeHost.configured ? codeHost.server : t('Not set up on this server')}
                                        </small>
                                    </span>
                                    <button
                                        type="button"
                                        disabled={!codeHost.configured}
                                        onClick={() => connect(codeHost.value)}
                                        className={cn(buttonClass, 'mt-auto h-8 justify-center text-sm')}
                                        data-test={`connect-${codeHost.value}`}
                                    >
                                        {t('Connect')}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </SettingsCard>

                {connection && (
                    <>
                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">{t('Repositories')}</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    {repositories.length === 0
                                        ? t('Link the repositories whose work should show up on this board.')
                                        : choice(
                                              ':count repository is linked to :project.',
                                              ':count repositories are linked to :project.',
                                              repositories.length,
                                              { project: project.name },
                                          )}
                                </p>
                            </header>

                            {repositories.length > 0 && (
                                <div>
                                    {repositories.map((repository) => (
                                        <div
                                            key={repository.id}
                                            className="flex items-center gap-2.5 border-b border-border py-2.5 last:border-b-0"
                                            data-test={`repository-${repository.id}`}
                                        >
                                            <CodeHostLogo codeHost={connection.provider} className="size-7" />
                                            <a
                                                href={repository.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-sm font-medium hover:text-link"
                                            >
                                                {repository.full_name}
                                                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => unlink(repository)}
                                                aria-label={t('Unlink :name', { name: repository.full_name })}
                                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                                data-test={`unlink-${repository.id}`}
                                            >
                                                {t('Unlink')}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <form onSubmit={link} className="grid gap-1.5">
                                <label htmlFor="repository" className="text-xs font-semibold text-muted-foreground">
                                    {t('Link a repository')}
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        id="repository"
                                        list="available-repositories"
                                        value={form.data.repository}
                                        onChange={(event) => form.setData('repository', event.target.value)}
                                        placeholder={
                                            connection.provider === 'gitlab'
                                                ? 'group/subgroup/project'
                                                : 'owner/repository'
                                        }
                                        autoComplete="off"
                                        className={inputClass}
                                        data-test="repository-input"
                                    />
                                    <button
                                        type="submit"
                                        disabled={form.processing || form.data.repository.trim() === ''}
                                        className={cn(buttonClass, primaryClass, 'shrink-0 text-sm')}
                                        data-test="link-repository"
                                    >
                                        <Link2 aria-hidden="true" className="size-4" />
                                        {t('Link')}
                                    </button>
                                </div>
                                <datalist id="available-repositories">
                                    {(available ?? []).map((name) => (
                                        <option key={name} value={name} aria-label={name} />
                                    ))}
                                </datalist>
                                <InputError message={form.errors.repository} />
                                <p className="text-[13px] text-muted-foreground">
                                    {t(
                                        'Type the path or paste its URL. A webhook is added so updates arrive on their own.',
                                    )}
                                </p>
                            </form>
                        </SettingsCard>

                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">{t('Automation')}</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    {t('Move the linked items as their :requests progress.', {
                                        requests: `${terms.name}s`,
                                    })}
                                </p>
                            </header>
                            <div className="grid gap-3.5 sm:grid-cols-2">
                                {(
                                    [
                                        ['opened_column_id', t('When a :request is opened', { request: terms.name })],
                                        ['merged_column_id', t('When a :request is merged', { request: terms.name })],
                                    ] as const
                                ).map(([field, label]) => (
                                    <div key={field} className="grid gap-1.5">
                                        <label htmlFor={field} className="text-xs font-semibold text-muted-foreground">
                                            {label}
                                        </label>
                                        <NativeSelect
                                            id={field}
                                            value={connection[field] ?? ''}
                                            onChange={(event) => changeAutomation(field, event.target.value)}
                                            compact
                                            data-test={field}
                                        >
                                            <option value="">{t('Don’t move')}</option>
                                            {columns.map((column) => (
                                                <option key={column.id} value={column.id}>
                                                    {t('Move to :column', { column: column.name })}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </div>
                                ))}
                            </div>
                        </SettingsCard>

                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">{t('How items are linked')}</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    {t('Mention the item key and the work shows up in its Development section.')}
                                </p>
                            </header>
                            <ul className="grid gap-2 text-sm">
                                <li>
                                    {t('Branch name:')}{' '}
                                    <code className="rounded bg-column px-1.5 py-0.5">
                                        feature/{project.key}-123-login
                                    </code>
                                </li>
                                <li>
                                    {t('Commit message:')}{' '}
                                    <code className="rounded bg-column px-1.5 py-0.5">
                                        {project.key}-123 {t('Add the login form')}
                                    </code>
                                </li>
                                <li>
                                    {t(':Request title:', {
                                        Request: terms.name.charAt(0).toUpperCase() + terms.name.slice(1),
                                        request: terms.name,
                                    })}{' '}
                                    <code className="rounded bg-column px-1.5 py-0.5">
                                        {project.key}-123 {t('Login page')}
                                    </code>
                                </li>
                            </ul>
                        </SettingsCard>

                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">{t('Latest updates')}</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    {updates.length === 0
                                        ? t(
                                              'Nothing has arrived yet. Push a branch that mentions an item key to see it here.',
                                          )
                                        : t('The most recent activity from the linked repositories.')}
                                </p>
                            </header>
                            {updates.length > 0 && (
                                <ul data-test="updates">
                                    {updates.map((update) => {
                                        const Icon = updateIcons[update.kind]

                                        return (
                                            <li
                                                key={update.key}
                                                className="flex items-center gap-2.5 border-b border-border py-2.5 text-sm last:border-b-0"
                                            >
                                                <Icon
                                                    aria-hidden="true"
                                                    className={cn('size-4 shrink-0', updateColors[update.kind])}
                                                />
                                                <span className="min-w-0 flex-1">
                                                    <b className="block truncate font-medium">
                                                        {update.kind === 'branch'
                                                            ? update.title
                                                            : `${terms.prefix}${update.number} ${update.title}`}
                                                    </b>
                                                    <small className="block truncate text-xs text-muted-foreground">
                                                        {update.repository}
                                                        {update.kind === 'branch' &&
                                                            ` · ${choice(':count commit', ':count commits', update.number)}`}
                                                    </small>
                                                </span>
                                                {update.at && (
                                                    <small className="shrink-0 text-xs text-muted-foreground">
                                                        {ago(update.at, trans)}
                                                    </small>
                                                )}
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </SettingsCard>
                    </>
                )}
            </div>

            {disconnecting && current && (
                <ConfirmDialog
                    title={t('Disconnect :name?', { name: current.label })}
                    message={t(
                        'Its webhooks are removed and the branches and :requests recorded for :project are forgotten. You can connect again at any time.',
                        { requests: `${terms.name}s`, project: project.name },
                    )}
                    confirmLabel={t('Disconnect')}
                    processing={processing}
                    onConfirm={disconnect}
                    onClose={() => setDisconnecting(false)}
                />
            )}
        </>
    )
}

Integration.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: show(props.project.id) },
    ],
})
