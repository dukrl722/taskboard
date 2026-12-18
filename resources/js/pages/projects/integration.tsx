import { Head, router, useForm } from '@inertiajs/react'
import { ExternalLink, GitBranch, GitMerge, GitPullRequest, GitPullRequestClosed, Link2 } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'

import CodeHostAuthorizationController from '@/actions/App/Http/Controllers/CodeHostAuthorizationController'
import CodeHostConnectionController from '@/actions/App/Http/Controllers/CodeHostConnectionController'
import RepositoryController from '@/actions/App/Http/Controllers/RepositoryController'
import ConfirmDialog from '@/components/access/confirm-dialog'
import { ago, plural } from '@/components/board/dates'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import type { CodeHostOption, CodeHostValue } from '@/components/code-host/code-host-logo'
import CodeHostLogo, { pullRequestTerms } from '@/components/code-host/code-host-logo'
import InputError from '@/components/input-error'
import SettingsCard from '@/components/settings-card'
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
            <Head title={`${project.name} integrations`} />

            <ProjectTabs projectId={project.id} current="Integrations" canManage />

            <header className="mt-4 mb-4">
                <h1 className="text-[28px]/[1.2] font-semibold">Integrations</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Follow branches, {terms.name}s and checks of {project.name} without leaving the board.
                </p>
            </header>

            <div className="grid max-w-190 gap-5">
                <SettingsCard>
                    <header>
                        <h2 className="mb-1 text-lg font-semibold">Code host</h2>
                        <p className="text-[13px] text-muted-foreground">
                            {connection
                                ? 'Branches, commits and reviews are recorded as they happen.'
                                : 'Connect the place where the code of this project lives.'}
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
                                    Connected as @{connection.account} on {connection.server}
                                    {connection.connected_at && ` · ${ago(connection.connected_at)}`}
                                </small>
                            </span>
                            <button
                                type="button"
                                onClick={() => setDisconnecting(true)}
                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                data-test="disconnect-code-host"
                            >
                                Disconnect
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
                                            {codeHost.configured ? codeHost.server : 'Not set up on this server'}
                                        </small>
                                    </span>
                                    <button
                                        type="button"
                                        disabled={!codeHost.configured}
                                        onClick={() => connect(codeHost.value)}
                                        className={cn(buttonClass, 'mt-auto h-8 justify-center text-sm')}
                                        data-test={`connect-${codeHost.value}`}
                                    >
                                        Connect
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
                                <h2 className="mb-1 text-lg font-semibold">Repositories</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    {repositories.length === 0
                                        ? 'Link the repositories whose work should show up on this board.'
                                        : `${plural(repositories.length, 'repository is', 'repositories are')} linked to ${project.name}.`}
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
                                                aria-label={`Unlink ${repository.full_name}`}
                                                className={cn(buttonClass, 'h-8 text-sm text-destructive')}
                                                data-test={`unlink-${repository.id}`}
                                            >
                                                Unlink
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <form onSubmit={link} className="grid gap-1.5">
                                <label htmlFor="repository" className="text-xs font-semibold text-muted-foreground">
                                    Link a repository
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
                                        Link
                                    </button>
                                </div>
                                <datalist id="available-repositories">
                                    {(available ?? []).map((name) => (
                                        <option key={name} value={name} aria-label={name} />
                                    ))}
                                </datalist>
                                <InputError message={form.errors.repository} />
                                <p className="text-[13px] text-muted-foreground">
                                    Type the path or paste its URL. A webhook is added so updates arrive on their own.
                                </p>
                            </form>
                        </SettingsCard>

                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">Automation</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    Move the linked items as their {terms.name}s progress.
                                </p>
                            </header>
                            <div className="grid gap-3.5 sm:grid-cols-2">
                                {(
                                    [
                                        ['opened_column_id', `When a ${terms.name} is opened`],
                                        ['merged_column_id', `When a ${terms.name} is merged`],
                                    ] as const
                                ).map(([field, label]) => (
                                    <div key={field} className="grid gap-1.5">
                                        <label htmlFor={field} className="text-xs font-semibold text-muted-foreground">
                                            {label}
                                        </label>
                                        <select
                                            id={field}
                                            value={connection[field] ?? ''}
                                            onChange={(event) => changeAutomation(field, event.target.value)}
                                            className={cn(inputClass, 'cursor-pointer')}
                                            data-test={field}
                                        >
                                            <option value="">Don’t move</option>
                                            {columns.map((column) => (
                                                <option key={column.id} value={column.id}>
                                                    Move to {column.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                        </SettingsCard>

                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">How items are linked</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    Mention the item key and the work shows up in its Development section.
                                </p>
                            </header>
                            <ul className="grid gap-2 text-sm">
                                <li>
                                    Branch name:{' '}
                                    <code className="rounded bg-column px-1.5 py-0.5">
                                        feature/{project.key}-123-login
                                    </code>
                                </li>
                                <li>
                                    Commit message:{' '}
                                    <code className="rounded bg-column px-1.5 py-0.5">
                                        {project.key}-123 Add the login form
                                    </code>
                                </li>
                                <li>
                                    {terms.name.charAt(0).toUpperCase() + terms.name.slice(1)} title:{' '}
                                    <code className="rounded bg-column px-1.5 py-0.5">
                                        {project.key}-123 Login page
                                    </code>
                                </li>
                            </ul>
                        </SettingsCard>

                        <SettingsCard>
                            <header>
                                <h2 className="mb-1 text-lg font-semibold">Latest updates</h2>
                                <p className="text-[13px] text-muted-foreground">
                                    {updates.length === 0
                                        ? 'Nothing has arrived yet. Push a branch that mentions an item key to see it here.'
                                        : 'The most recent activity from the linked repositories.'}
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
                                                            ` · ${plural(update.number, 'commit', 'commits')}`}
                                                    </small>
                                                </span>
                                                {update.at && (
                                                    <small className="shrink-0 text-xs text-muted-foreground">
                                                        {ago(update.at)}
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
                    title={`Disconnect ${current.label}?`}
                    message={`Its webhooks are removed and the branches and ${terms.name}s recorded for ${project.name} are forgotten. You can connect again at any time.`}
                    confirmLabel="Disconnect"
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
