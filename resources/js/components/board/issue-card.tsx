import { GitBranch, Paperclip } from 'lucide-react'

import { Label, PriorityIcon, TypeIcon } from '@/components/board/icons'
import type { Epic, Issue, Person } from '@/components/board/types'
import type { CodeHostValue } from '@/components/code-host/code-host-logo'
import { pullRequestTerms } from '@/components/code-host/code-host-logo'
import { EpicTag } from '@/components/epic/epic-tag'
import { pullRequestColors, pullRequestIcons } from '@/components/issue/development-section'
import PersonAvatar from '@/components/person-avatar'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    issue: Issue
    codeHost?: CodeHostValue | null
    assignee: Person | undefined
    epic?: Epic
    dragging: boolean
    draggable: boolean
    onDragStart: (event: React.DragEvent) => void
    onDragEnd: () => void
    onOpen: () => void
}

export default function IssueCard({
    issue,
    codeHost,
    assignee,
    epic,
    dragging,
    draggable,
    onDragStart,
    onDragEnd,
    onOpen,
}: Readonly<Props>) {
    const { t, choice } = useTrans()

    return (
        // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
            draggable={draggable}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            data-issue={issue.id}
            data-test={`issue-${issue.key}`}
            className={cn(
                'relative block w-full rounded-md bg-card px-2.5 pt-2.5 pb-2 text-left shadow-[0_1px_0_var(--border),0_0_0_1px_var(--border)] hover:shadow-[0_0_0_1px_var(--link)]',
                draggable && 'cursor-grab',
                dragging && 'opacity-40',
            )}
        >
            {(issue.labels.length > 0 || epic) && (
                <div className="mb-1.5 flex flex-wrap gap-1">
                    {epic && <EpicTag epic={epic} />}
                    {issue.labels.map((label) => (
                        <Label key={label} label={label} />
                    ))}
                </div>
            )}
            <p className="mb-2 text-[15px]">
                <button
                    type="button"
                    onClick={onOpen}
                    className="cursor-grab text-left after:absolute after:inset-0 after:rounded-md focus-visible:outline-0 focus-visible:after:outline-2 focus-visible:after:outline-link"
                    data-test={`open-${issue.key}`}
                >
                    {issue.title}
                </button>
            </p>
            <div className="flex items-center gap-1.75 text-[13px] text-muted-foreground">
                <TypeIcon type={issue.type} />
                <span className="font-medium">{issue.key}</span>
                <PriorityIcon priority={issue.priority} />
                {issue.development && <DevelopmentIcon development={issue.development} codeHost={codeHost} />}
                {!!issue.attachments_count && (
                    <span
                        title={choice(':count attachment', ':count attachments', issue.attachments_count)}
                        className="inline-flex items-center gap-0.5 text-xs"
                        data-test="issue-attachments-count"
                    >
                        <Paperclip aria-hidden="true" className="size-3.25" />
                        {issue.attachments_count}
                    </span>
                )}
                <span
                    title={t('Story points')}
                    className={cn(
                        'ml-auto h-4 min-w-6 rounded-[3px] bg-points px-1.25 text-center text-xs/4 font-semibold text-foreground',
                        !issue.points && 'invisible',
                    )}
                >
                    {issue.points ?? 0}
                </span>
                <PersonAvatar person={assignee} className="size-6 border-0" />
            </div>
        </div>
    )
}

const stateLabels: Record<NonNullable<NonNullable<Issue['development']>['state']>, string> = {
    open: ':request :number open',
    draft: ':request :number draft',
    merged: ':request :number merged',
    declined: ':request :number declined',
}

function DevelopmentIcon({
    development,
    codeHost,
}: Readonly<{ development: NonNullable<Issue['development']>; codeHost: CodeHostValue | null | undefined }>) {
    const { t, choice } = useTrans()
    const terms = pullRequestTerms(codeHost)
    const Icon = development.state ? pullRequestIcons[development.state] : GitBranch
    const failing = development.checks === 'failed'
    const request = t(codeHost === 'gitlab' ? 'Merge request' : 'Pull request')
    const status = development.state
        ? t(stateLabels[development.state], { request, number: `${terms.prefix}${development.number}` })
        : ''
    const label = development.state
        ? failing
            ? t(':status, checks failing', { status })
            : status
        : choice(':count branch', ':count branches', development.branches)

    return (
        <span title={label} className="relative inline-flex" data-test="issue-development-icon">
            <span className="sr-only">{label}</span>
            <Icon
                aria-hidden="true"
                className={cn('size-3.5', development.state && pullRequestColors[development.state])}
            />
            {failing && (
                <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-destructive ring-1 ring-card" />
            )}
        </span>
    )
}
