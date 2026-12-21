import { Head, Link, router } from '@inertiajs/react'
import { ArrowLeft, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import ReleaseIssueController from '@/actions/App/Http/Controllers/ReleaseIssueController'
import ReleasePublicationController from '@/actions/App/Http/Controllers/ReleasePublicationController'
import ConfirmDialog from '@/components/access/confirm-dialog'
import ViewOnlyBadge from '@/components/access/view-only-badge'
import { TypeIcon } from '@/components/board/icons'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import type { Can, Column, Epic, IssueDetail, Person, Release, Sprint } from '@/components/board/types'
import IssueDialog from '@/components/issue/issue-dialog'
import { useIssueDialog } from '@/components/issue/use-issue-dialog'
import AddItemsDialog from '@/components/release/add-items-dialog'
import type { Candidate } from '@/components/release/add-items-dialog'
import { ReleaseFacts, ReleaseStatusBadge, useReleaseProgress } from '@/components/release/release-summary'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { index as releasesIndex, show } from '@/routes/projects/releases'

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum' }
    can: Can
    release: Release
    candidates: Candidate[]
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    sprints: Pick<Sprint, 'id' | 'name' | 'status'>[]
    people: Person[]
    epics: Epic[]
    issue: IssueDetail | null
}

const options = { preserveScroll: true, preserveState: true }

const showError = (errors: Record<string, string>) => {
    const message = Object.values(errors)[0]

    if (message) {
        toast.error(message)
    }
}

export default function ReleasePage(props: Readonly<Props>) {
    const { t, choice } = useTrans()
    const { release } = props
    const detail = useIssueDialog(props.issue)
    const { done, open } = useReleaseProgress(props.columns)(release)
    const target = { project: props.project.id, release: release.id }
    const editable = props.can.contribute
    const [adding, setAdding] = useState(false)
    const [confirming, setConfirming] = useState(false)
    const [publishing, setPublishing] = useState(false)
    const columnName = (id: number) => props.columns.find((column) => column.id === id)?.name

    const remove = (issue: Candidate) =>
        router.delete(ReleaseIssueController.destroy({ ...target, issue: issue.id }).url, {
            ...options,
            onSuccess: () => toast.success(t(':key removed from :name', { key: issue.key, name: release.name })),
            onError: showError,
        })

    const publish = () =>
        router.post(
            ReleasePublicationController.store(target).url,
            {},
            {
                preserveScroll: true,
                onStart: () => setPublishing(true),
                onSuccess: () => setConfirming(false),
                onError: showError,
                onFinish: () => setPublishing(false),
            },
        )

    return (
        <>
            <Head title={t(':name release', { name: release.name })} />

            <ProjectTabs projectId={props.project.id} current="Releases" canManage={props.can.manage} />

            <div className="relative -mx-[max(16px,3vw)] min-h-0 flex-1 overflow-auto px-[max(16px,3vw)] pt-3.5 pb-6">
                <Link
                    href={releasesIndex(props.project.id)}
                    className="mb-2.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    {t('All releases')}
                </Link>

                <section className="rounded-lg bg-column p-4" data-test="release-summary">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="m-0 text-xl font-semibold">{release.name}</h1>
                        <ReleaseStatusBadge status={release.status} />
                        <span className="flex-1" />
                        {release.status !== 'released' && props.can.manage && (
                            <button
                                type="button"
                                onClick={() => setConfirming(true)}
                                className={cn(
                                    buttonClass,
                                    'h-8 border-primary bg-primary px-3 text-sm text-white hover:bg-primary hover:brightness-110',
                                )}
                                data-test="publish-release"
                            >
                                {t('Release')}
                            </button>
                        )}
                        {!props.can.contribute && <ViewOnlyBadge />}
                    </div>
                    <ReleaseFacts release={release} done={done} />
                </section>

                <section className="mt-5" aria-labelledby="release-items-title">
                    <div className="mb-2 flex items-center gap-2">
                        <h2 id="release-items-title" className="text-base font-semibold">
                            {t('Items')}{' '}
                            <span className="rounded bg-border px-1.5 text-xs font-semibold">
                                {release.issues.length}
                            </span>
                            {open > 0 && release.status !== 'released' && (
                                <span className="ml-2 text-sm font-normal text-muted-foreground">
                                    {choice(':count item is not done yet.', ':count items are not done yet.', open)}
                                </span>
                            )}
                        </h2>
                        {editable && (
                            <button
                                type="button"
                                onClick={() => setAdding(true)}
                                className={cn(buttonClass, 'ml-auto h-8 gap-1.5 px-2.5 text-sm')}
                                data-test="add-items"
                            >
                                <Plus aria-hidden="true" className="size-4" />
                                {t('Add items')}
                            </button>
                        )}
                    </div>
                    {release.issues.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{t('No items in this release yet.')}</p>
                    ) : (
                        <ul className="grid gap-0.5" data-test="release-items">
                            {release.issues.map((issue) => (
                                <li
                                    key={issue.id}
                                    className="relative flex min-h-9 items-center gap-2.5 rounded-md bg-card px-2 py-1.5 text-sm hover:shadow-[0_0_0_1px_var(--link)]"
                                >
                                    <TypeIcon type={issue.type} />
                                    <span className="w-15 shrink-0 text-[13px] text-muted-foreground">{issue.key}</span>
                                    <button
                                        type="button"
                                        onClick={() => detail.open(issue.key)}
                                        className="min-w-0 truncate text-left after:absolute after:inset-0 after:rounded-md focus-visible:outline-0 focus-visible:after:outline-2 focus-visible:after:outline-link"
                                        data-test={`open-${issue.key}`}
                                    >
                                        {issue.title}
                                    </button>
                                    <span className="ml-auto text-[13px] whitespace-nowrap text-muted-foreground">
                                        {columnName(issue.column_id)}
                                    </span>
                                    {editable && (
                                        <button
                                            type="button"
                                            onClick={() => remove(issue)}
                                            aria-label={t('Remove :key from :name', {
                                                key: issue.key,
                                                name: release.name,
                                            })}
                                            title={t('Remove from release')}
                                            className="relative z-1 grid size-6 place-items-center rounded text-muted-foreground hover:bg-column hover:text-destructive"
                                            data-test={`remove-${issue.key}`}
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            {detail.issue && props.columns[0] && (
                <IssueDialog
                    key={detail.issue.key}
                    project={props.project}
                    issue={detail.issue}
                    defaults={{ column_id: props.columns[0].id, sprint_id: null }}
                    columns={props.columns}
                    people={props.people}
                    epics={props.epics}
                    sprints={props.sprints}
                    can={props.can}
                    onClose={detail.close}
                />
            )}
            {adding && (
                <AddItemsDialog
                    projectId={props.project.id}
                    release={release}
                    candidates={props.candidates}
                    columns={props.columns}
                    onClose={() => setAdding(false)}
                />
            )}
            {confirming && (
                <ConfirmDialog
                    title={t('Release :name?', { name: release.name })}
                    message={[
                        t(':name will be marked as released today.', { name: release.name }),
                        open > 0
                            ? choice(':count item is not done yet.', ':count items are not done yet.', open)
                            : null,
                        t('This can’t be undone.'),
                    ]
                        .filter(Boolean)
                        .join(' ')}
                    confirmLabel={t('Release')}
                    tone="primary"
                    processing={publishing}
                    onConfirm={publish}
                    onClose={() => setConfirming(false)}
                />
            )}
        </>
    )
}

ReleasePage.layout = (props: Props) => ({
    fill: true,
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: releasesIndex(props.project.id) },
        { title: props.release.name, href: show({ project: props.project.id, release: props.release.id }) },
    ],
})
