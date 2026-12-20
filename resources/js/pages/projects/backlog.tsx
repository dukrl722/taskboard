import { Head, router } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import IssueAssigneeController from '@/actions/App/Http/Controllers/IssueAssigneeController'
import IssueController from '@/actions/App/Http/Controllers/IssueController'
import IssueSprintController from '@/actions/App/Http/Controllers/IssueSprintController'
import IssueStatusController from '@/actions/App/Http/Controllers/IssueStatusController'
import SprintActivationController from '@/actions/App/Http/Controllers/SprintActivationController'
import SprintCompletionController from '@/actions/App/Http/Controllers/SprintCompletionController'
import SprintController from '@/actions/App/Http/Controllers/SprintController'
import ViewOnlyBadge from '@/components/access/view-only-badge'
import BacklogRow from '@/components/backlog/backlog-row'
import BacklogSection from '@/components/backlog/backlog-section'
import BulkBar from '@/components/backlog/bulk-bar'
import FilterControls from '@/components/board/filter-controls'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import SprintMenu from '@/components/board/sprint-menu'
import type { Can, Column, Filters, Issue, IssueDetail, Person, Sprint } from '@/components/board/types'
import IssueDialog from '@/components/issue/issue-dialog'
import { useIssueDialog } from '@/components/issue/use-issue-dialog'
import { useProjectUpdates } from '@/hooks/use-project-updates'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { show } from '@/routes/projects/backlog'

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum' }
    can: Can
    sprints: Sprint[]
    issues: Issue[]
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    people: Person[]
    issue: IssueDetail | null
}

const options = { preserveScroll: true, preserveState: true }
const categories: Column['category'][] = ['todo', 'in_progress', 'done']

const matches = (issue: Issue, filters: Filters): boolean => {
    const query = filters.query.trim().toLowerCase()

    return (
        (filters.people.size === 0 || filters.people.has(issue.assignee_id)) &&
        (filters.type === '' || issue.type === filters.type) &&
        (filters.priority === '' || String(issue.priority) === filters.priority) &&
        (query === '' || `${issue.title} ${issue.key} ${issue.labels.join(' ')}`.toLowerCase().includes(query))
    )
}

const insertBefore = (section: HTMLElement, clientY: number, moving: number[]): number | null => {
    const rows = [...section.querySelectorAll<HTMLElement>('[data-row]')].filter(
        (row) => !moving.includes(Number(row.dataset.row)),
    )
    const next = rows.find((row) => {
        const box = row.getBoundingClientRect()

        return clientY < box.top + box.height / 2
    })

    return next ? Number(next.dataset.row) : null
}

export default function Backlog(props: Readonly<Props>) {
    useProjectUpdates(props.project.id)
    const { t } = useTrans()
    const [source, setSource] = useState(props.issues)
    const [issues, setIssues] = useState(props.issues)
    const [filters, setFilters] = useState<Filters>({
        query: '',
        people: new Set(),
        type: '',
        priority: '',
        lanes: false,
    })
    const [selected, setSelected] = useState<Set<number>>(new Set())
    const [lastChecked, setLastChecked] = useState<number | null>(null)
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
    const [creating, setCreating] = useState<string | null>(null)
    const [dragging, setDragging] = useState<number[]>([])
    const [dropOn, setDropOn] = useState<string | null>(null)

    if (source !== props.issues) {
        setSource(props.issues)
        setIssues(props.issues)
        setSelected(new Set([...selected].filter((id) => props.issues.some((issue) => issue.id === id))))
    }

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement

            if (event.key === 'Escape' && !target.closest('input, textarea, select, dialog')) {
                setSelected(new Set())
            }
        }

        document.addEventListener('keydown', onKey)

        return () => document.removeEventListener('keydown', onKey)
    }, [])

    const active = props.sprints.find((sprint) => sprint.status === 'active') ?? null
    const detail = useIssueDialog(props.issue)
    const category = (issue: Issue) => props.columns.find((column) => column.id === issue.column_id)?.category ?? 'todo'
    const sections: (Sprint | null)[] = [...props.sprints, null]
    const sectionKey = (sprint: Sprint | null) => (sprint ? String(sprint.id) : 'backlog')
    const ids = [...selected]

    const moveIssues = (moving: number[], sprint: number | null, before: number | null) => {
        const moved = issues
            .filter((issue) => moving.includes(issue.id))
            .map((issue) => ({ ...issue, sprint_id: sprint }))
        const rest = issues.filter((issue) => !moving.includes(issue.id))
        const at = before === null ? -1 : rest.findIndex((issue) => issue.id === before)
        const position = at >= 0 ? at : rest.length

        setIssues([...rest.slice(0, position), ...moved, ...rest.slice(position)])

        if (moving.length > 1) {
            setSelected(new Set())
        }

        router.put(
            IssueSprintController.update(props.project.id).url,
            { issues: moving, sprint_id: sprint, before_id: before },
            options,
        )
    }

    const changeStatus = (moving: number[], column: number) => {
        setIssues(issues.map((issue) => (moving.includes(issue.id) ? { ...issue, column_id: column } : issue)))
        router.put(IssueStatusController.update(props.project.id).url, { issues: moving, column_id: column }, options)
    }

    const assign = (person: number | null) => {
        setIssues(issues.map((issue) => (selected.has(issue.id) ? { ...issue, assignee_id: person } : issue)))
        router.put(IssueAssigneeController.update(props.project.id).url, { issues: ids, assignee_id: person }, options)
    }

    const remove = () => {
        setIssues(issues.filter((issue) => !selected.has(issue.id)))
        setSelected(new Set())
        router.delete(IssueController.destroy(props.project.id).url, { ...options, data: { issues: ids } })
    }

    const select = (sectionIssues: Issue[], issue: Issue, checked: boolean, range: boolean) => {
        const next = new Set(selected)
        const order = sectionIssues.map((candidate) => candidate.id)
        const from = lastChecked === null ? -1 : order.indexOf(lastChecked)
        const span =
            range && from >= 0
                ? order.slice(Math.min(from, order.indexOf(issue.id)), Math.max(from, order.indexOf(issue.id)) + 1)
                : [issue.id]

        span.forEach((id) => (checked ? next.add(id) : next.delete(id)))
        setSelected(next)
        setLastChecked(issue.id)
    }

    const sprintAction = (sprint: Sprint | null) => {
        const onError = (errors: Record<string, string>) => errors.sprint && toast(errors.sprint)

        if (!sprint) {
            router.post(SprintController.store(props.project.id).url, {}, { ...options, onError })
        } else if (sprint.status === 'active') {
            router.post(
                SprintCompletionController.store({ project: props.project.id, sprint: sprint.id }).url,
                {},
                { ...options, onError },
            )
        } else {
            router.post(
                SprintActivationController.store({ project: props.project.id, sprint: sprint.id }).url,
                {},
                { ...options, onError },
            )
        }
    }

    const create = (sprint: Sprint | null, title: string) => {
        router.post(
            IssueController.store(props.project.id).url,
            { column_id: props.columns[0]?.id, title, type: 'task', assignee_id: null, sprint_id: sprint?.id ?? null },
            options,
        )
    }

    return (
        <>
            <Head title={t(':name backlog', { name: props.project.name })} />

            <ProjectTabs projectId={props.project.id} current="Backlog" canManage={props.can.manage} />

            <div className="mt-3 flex flex-wrap items-center gap-2 pb-1.5">
                <FilterControls
                    filters={filters}
                    people={props.people.filter(
                        (person) => person.assignable || issues.some((issue) => issue.assignee_id === person.id),
                    )}
                    onFiltersChange={setFilters}
                />
                <span className="flex-1" />
                {props.can.contribute ? (
                    <button
                        type="button"
                        onClick={detail.create}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                        )}
                    >
                        {t('Create')}
                    </button>
                ) : (
                    <ViewOnlyBadge />
                )}
                <SprintMenu
                    sprint={active}
                    projectId={props.project.id}
                    kanban={props.project.template === 'kanban'}
                    columns={props.columns}
                    issues={issues}
                />
            </div>

            <div className="relative -mx-[max(16px,3vw)] min-h-0 flex-1 overflow-auto px-[max(16px,3vw)] pt-3.5 pb-6">
                {sections.map((sprint) => {
                    const key = sectionKey(sprint)
                    const all = issues.filter((issue) => issue.sprint_id === (sprint?.id ?? null))
                    const visible = all.filter((issue) => matches(issue, filters))
                    const sums = categories.map((name) =>
                        all
                            .filter((issue) => category(issue) === name)
                            .reduce((sum, issue) => sum + (issue.points ?? 0), 0),
                    ) as [number, number, number]
                    const selectedHere = visible.filter((issue) => selected.has(issue.id)).length

                    return (
                        <BacklogSection
                            key={key}
                            sprint={sprint}
                            can={props.can}
                            total={all.length}
                            sums={sums}
                            selectedCount={selectedHere}
                            visibleCount={visible.length}
                            collapsed={collapsed.has(key)}
                            dropping={dropOn === key}
                            creating={creating === key}
                            emptyText={
                                all.length > 0
                                    ? t('No items match the filters')
                                    : sprint
                                      ? t('Drag items from the backlog to plan this sprint')
                                      : t('Your backlog is empty')
                            }
                            onToggle={() => {
                                const next = new Set(collapsed)

                                if (next.has(key)) {
                                    next.delete(key)
                                } else {
                                    next.add(key)
                                }

                                setCollapsed(next)
                            }}
                            onSelectAll={() => {
                                const next = new Set(selected)
                                const everything = selectedHere === visible.length

                                visible.forEach((issue) => (everything ? next.delete(issue.id) : next.add(issue.id)))
                                setSelected(next)
                            }}
                            onAction={() => sprintAction(sprint)}
                            onCreatingChange={(open) => setCreating(open ? key : null)}
                            onCreate={(title) => create(sprint, title)}
                            onDragOver={(event) => {
                                if (dragging.length > 0) {
                                    event.preventDefault()
                                    setDropOn(key)
                                }
                            }}
                            onDrop={(event) => {
                                if (dragging.length === 0) {
                                    return
                                }

                                event.preventDefault()
                                moveIssues(
                                    dragging,
                                    sprint?.id ?? null,
                                    insertBefore(event.currentTarget, event.clientY, dragging),
                                )
                                setDragging([])
                                setDropOn(null)
                            }}
                        >
                            {visible.length > 0
                                ? visible.map((issue) => (
                                      <BacklogRow
                                          key={issue.id}
                                          issue={issue}
                                          columns={props.columns}
                                          assignee={props.people.find((person) => person.id === issue.assignee_id)}
                                          selected={selected.has(issue.id)}
                                          dragging={dragging.includes(issue.id)}
                                          editable={props.can.contribute}
                                          onSelect={(checked, range) => select(visible, issue, checked, range)}
                                          onStatusChange={(column) => changeStatus([issue.id], column)}
                                          onDragStart={(event) => {
                                              event.dataTransfer.effectAllowed = 'move'
                                              setDragging(selected.has(issue.id) ? ids : [issue.id])
                                          }}
                                          onDragEnd={() => {
                                              setDragging([])
                                              setDropOn(null)
                                          }}
                                          onOpen={() => detail.open(issue.key)}
                                      />
                                  ))
                                : null}
                        </BacklogSection>
                    )
                })}

                {selected.size > 0 && props.can.contribute && (
                    <BulkBar
                        count={selected.size}
                        sprints={props.sprints}
                        columns={props.columns}
                        people={props.people}
                        onMove={(sprint) => {
                            moveIssues(ids, sprint, null)
                            setSelected(new Set())
                        }}
                        onStatus={(column) => changeStatus(ids, column)}
                        onAssign={assign}
                        onDelete={props.can.manage ? remove : null}
                        onClear={() => setSelected(new Set())}
                    />
                )}
            </div>

            {(detail.issue || detail.creating) && props.columns[0] && (
                <IssueDialog
                    key={detail.issue?.key ?? 'new'}
                    project={props.project}
                    issue={detail.issue}
                    defaults={{ column_id: props.columns[0].id, sprint_id: active?.id ?? null }}
                    columns={props.columns}
                    people={props.people}
                    sprints={props.sprints}
                    can={props.can}
                    onClose={detail.close}
                />
            )}
        </>
    )
}

Backlog.layout = (props: Props) => ({
    fill: true,
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: show(props.project.id) },
    ],
})
