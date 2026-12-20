import { Check, Copy, ExternalLink, GitBranch, GitMerge, GitPullRequest, GitPullRequestClosed } from 'lucide-react'
import { toast } from 'sonner'

import { ago } from '@/components/board/dates'
import { buttonClass } from '@/components/board/menu'
import type { CheckStatus, Development, PullRequestState } from '@/components/board/types'
import { pullRequestTerms } from '@/components/code-host/code-host-logo'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export const pullRequestIcons = {
    open: GitPullRequest,
    draft: GitPullRequest,
    merged: GitMerge,
    declined: GitPullRequestClosed,
}

export const pullRequestColors: Record<PullRequestState, string> = {
    open: 'text-green-600',
    draft: 'text-muted-foreground',
    merged: 'text-purple-600',
    declined: 'text-destructive',
}

const stateLabels: Record<PullRequestState, string> = {
    open: 'Open',
    draft: 'Draft',
    merged: 'Merged',
    declined: 'Declined',
}

const checkLabels: Record<CheckStatus, [string, string]> = {
    running: ['Checks running', 'bg-amber-500/15 text-amber-700 dark:text-amber-400'],
    passed: ['Checks passed', 'bg-green-600/15 text-green-700 dark:text-green-400'],
    failed: ['Checks failing', 'bg-destructive/15 text-destructive'],
}

const badge = 'rounded px-1.5 py-px text-[11px] font-semibold whitespace-nowrap'

const slug = (title: string) =>
    title
        .normalize('NFD')
        .replaceAll(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replaceAll(/[^a-z0-9]+/g, '-')
        .replaceAll(/^-+|-+$/g, '')
        .split('-')
        .slice(0, 5)
        .join('-')

export default function DevelopmentSection({
    development,
    issueKey,
    title,
}: Readonly<{ development: Development; issueKey: string; title: string }>) {
    const trans = useTrans()
    const { t, choice } = trans
    const terms = pullRequestTerms(development.provider)
    const gitlab = development.provider === 'gitlab'
    const branchesWithPullRequests = new Set(development.pull_requests.map((pullRequest) => pullRequest.source_branch))
    const command = `git checkout -b feature/${[issueKey.toLowerCase(), slug(title)].filter(Boolean).join('-')}`

    const copy = async () => {
        if (await navigator.clipboard?.writeText(command).then(() => true)) {
            toast(t('Copied the command'))
        }
    }

    return (
        <div className="grid gap-2.5" data-test="issue-development">
            {development.pull_requests.length === 0 && development.branches.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    {development.repositories.length === 0
                        ? t('Link a repository in Integrations to follow the work on this item.')
                        : gitlab
                          ? t(
                                'No branches or merge requests yet. Mention :key in a branch name, commit or merge request title.',
                                { key: issueKey },
                            )
                          : t(
                                'No branches or pull requests yet. Mention :key in a branch name, commit or pull request title.',
                                { key: issueKey },
                            )}
                </p>
            )}

            {development.pull_requests.map((pullRequest) => {
                const Icon = pullRequestIcons[pullRequest.state]

                return (
                    <a
                        key={pullRequest.id}
                        href={pullRequest.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex gap-2.5 rounded-md border border-border px-3 py-2.5 hover:border-link"
                        data-test={`pull-request-${pullRequest.number}`}
                    >
                        <Icon
                            aria-hidden="true"
                            className={cn('mt-0.5 size-4 shrink-0', pullRequestColors[pullRequest.state])}
                        />
                        <span className="min-w-0 flex-1 text-sm">
                            <span className="flex items-center gap-1.5">
                                <b className="truncate font-medium group-hover:text-link">
                                    {terms.prefix}
                                    {pullRequest.number} {pullRequest.title}
                                </b>
                                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                            </span>
                            <small className="block truncate text-xs text-muted-foreground">
                                {pullRequest.repository} · {pullRequest.source_branch} → {pullRequest.target_branch} · @
                                {pullRequest.author}
                                {pullRequest.updated_at && ` · ${ago(pullRequest.updated_at, trans)}`}
                            </small>
                            <span className="mt-1.5 flex flex-wrap gap-1.5">
                                <span className={cn(badge, 'bg-column', pullRequestColors[pullRequest.state])}>
                                    {t(stateLabels[pullRequest.state])}
                                </span>
                                {pullRequest.checks && (
                                    <span className={cn(badge, checkLabels[pullRequest.checks][1])}>
                                        {t(checkLabels[pullRequest.checks][0])}
                                    </span>
                                )}
                                {pullRequest.review && (
                                    <span
                                        className={cn(
                                            badge,
                                            pullRequest.review === 'approved'
                                                ? 'bg-green-600/15 text-green-700 dark:text-green-400'
                                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
                                        )}
                                    >
                                        {pullRequest.review === 'approved' ? t('Approved') : t('Changes requested')}
                                    </span>
                                )}
                            </span>
                        </span>
                    </a>
                )
            })}

            {development.branches.map((branch) => (
                <div
                    key={branch.id}
                    className="flex flex-wrap items-center gap-2.5 rounded-md border border-border px-3 py-2.5"
                    data-test={`branch-${branch.id}`}
                >
                    <GitBranch aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 text-sm">
                        <b className="block truncate font-medium">{branch.name}</b>
                        <small className="block truncate text-xs text-muted-foreground">
                            {branch.repository} · {choice(':count commit', ':count commits', branch.commits)}
                            {branch.last_commit_at && ` · ${ago(branch.last_commit_at, trans)}`}
                        </small>
                    </span>
                    {branchesWithPullRequests.has(branch.name) ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Check aria-hidden="true" className="size-3.5" />
                            {t(':short opened', { short: terms.short })}
                        </span>
                    ) : (
                        <a
                            href={branch.new_pull_request_url}
                            target="_blank"
                            rel="noreferrer"
                            className={cn(buttonClass, 'h-8 text-sm')}
                            data-test={`create-pull-request-${branch.id}`}
                        >
                            {gitlab ? t('Create merge request') : t('Create pull request')}
                        </a>
                    )}
                </div>
            ))}

            {development.repositories.length > 0 && (
                <div className="grid gap-1.5">
                    <span className="text-xs font-semibold text-muted-foreground">{t('Create a branch')}</span>
                    <div className="flex items-center gap-2 rounded-md border border-border bg-column py-1 pr-1 pl-3">
                        <code className="min-w-0 flex-1 truncate text-[13px]" data-test="branch-command">
                            {command}
                        </code>
                        <button
                            type="button"
                            onClick={copy}
                            aria-label={t('Copy the command')}
                            title={t('Copy the command')}
                            className={cn(buttonClass, 'size-8 justify-center px-0')}
                        >
                            <Copy aria-hidden="true" className="size-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
