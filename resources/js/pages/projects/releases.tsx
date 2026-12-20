import { Head, router } from '@inertiajs/react'
import { useState } from 'react'
import { toast } from 'sonner'

import ReleasePublicationController from '@/actions/App/Http/Controllers/ReleasePublicationController'
import ViewOnlyBadge from '@/components/access/view-only-badge'
import { TypeIcon } from '@/components/board/icons'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import type { Can, Column, Epic, IssueDetail, Person, Release, Sprint } from '@/components/board/types'
import IssueDialog from '@/components/issue/issue-dialog'
import { useIssueDialog } from '@/components/issue/use-issue-dialog'
import ReleaseDialog from '@/components/release/release-dialog'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { index as releasesIndex } from '@/routes/projects/releases'

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum' }
    can: Can
    releases: Release[]
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    sprints: Pick<Sprint, 'id' | 'name' | 'status'>[]
    people: Person[]
    epics: Epic[]
    issue: IssueDetail | null
}

const statusNames: Record<Release['status'], string> = {
    planned: 'Planned',
    in_progress: 'In progress',
    released: 'Released',
}

export default function Releases(props: Readonly<Props>) {
    const { t, date: formatDate } = useTrans()
    const fullDate = (date: string): string => formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' })
    const [creating, setCreating] = useState(false)
    const detail = useIssueDialog(props.issue)
    const category = (column: number) => props.columns.find((candidate) => candidate.id === column)?.category

    const publish = (release: Release) =>
        router.post(
            ReleasePublicationController.store({ project: props.project.id, release: release.id }).url,
            {},
            { preserveScroll: true, onError: (errors) => errors.release && toast(errors.release) },
        )

    return (
        <>
            <Head title={t(':name releases', { name: props.project.name })} />

            <ProjectTabs projectId={props.project.id} current="Releases" canManage={props.can.manage} />

            <div className="mt-3 flex flex-wrap items-center gap-2 pb-1.5">
                <span className="flex-1" />
                {props.can.manage ? (
                    <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                        )}
                        data-test="create-release"
                    >
                        {t('Create release')}
                    </button>
                ) : (
                    !props.can.contribute && <ViewOnlyBadge />
                )}
            </div>

            <div className="relative -mx-[max(16px,3vw)] min-h-0 flex-1 overflow-auto px-[max(16px,3vw)] pt-3.5 pb-6">
                {props.releases.length === 0 && (
                    <p className="p-7 text-center text-muted-foreground">{t('No releases yet for this project.')}</p>
                )}
                {props.releases.map((release) => {
                    const done = release.issues.filter((issue) => category(issue.column_id) === 'done').length
                    const date = release.released_on
                        ? t('Released :date', { date: fullDate(release.released_on) })
                        : release.due_on
                          ? t('Due :date', { date: fullDate(release.due_on) })
                          : t('No due date')

                    return (
                        <section
                            key={release.id}
                            className="mb-3.5 rounded-lg bg-column p-4"
                            data-test={`release-${release.name}`}
                        >
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="m-0 text-lg font-semibold">{release.name}</h2>
                                <span className="rounded px-2 py-px text-xs font-semibold [background:color-mix(in_srgb,var(--link)_20%,var(--card))]">
                                    {t(statusNames[release.status])}
                                </span>
                                <span className="flex-1" />
                                {release.status !== 'released' && props.can.manage && (
                                    <button
                                        type="button"
                                        onClick={() => publish(release)}
                                        className={cn(buttonClass, 'h-8 px-2.5 text-sm')}
                                        data-test={`publish-${release.name}`}
                                    >
                                        {t('Release')}
                                    </button>
                                )}
                            </div>
                            <p className="mt-1 mb-2.5 text-sm text-muted-foreground">
                                {[
                                    date,
                                    release.description,
                                    t(':done of :total done', { done, total: release.issues.length }),
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                            <div className="mb-1.5 h-1.5 overflow-hidden rounded-[3px] bg-border">
                                <i
                                    className="block h-full bg-success"
                                    style={{
                                        width: `${release.issues.length ? (done / release.issues.length) * 100 : 0}%`,
                                    }}
                                />
                            </div>
                            {release.issues.length > 0 && (
                                <ul className="mt-2.5 grid gap-0.5">
                                    {release.issues.map((issue) => (
                                        <li
                                            key={issue.id}
                                            className="relative flex items-center gap-2.5 rounded-md bg-card px-2 py-1.5 text-sm hover:shadow-[0_0_0_1px_var(--link)]"
                                        >
                                            <TypeIcon type={issue.type} />
                                            <span className="w-15 shrink-0 text-[13px] text-muted-foreground">
                                                {issue.key}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => detail.open(issue.key)}
                                                className="truncate text-left after:absolute after:inset-0 after:rounded-md focus-visible:outline-0 focus-visible:after:outline-2 focus-visible:after:outline-link"
                                                data-test={`open-${issue.key}`}
                                            >
                                                {issue.title}
                                            </button>
                                            <span className="ml-auto text-[13px] whitespace-nowrap text-muted-foreground">
                                                {props.columns.find((column) => column.id === issue.column_id)?.name}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )
                })}
            </div>

            {creating && <ReleaseDialog projectId={props.project.id} onClose={() => setCreating(false)} />}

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
        </>
    )
}

Releases.layout = (props: Props) => ({
    fill: true,
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: releasesIndex(props.project.id) },
    ],
})
