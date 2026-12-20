import { Head, router } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import IssueAssigneeController from '@/actions/App/Http/Controllers/IssueAssigneeController'
import IssueController from '@/actions/App/Http/Controllers/IssueController'
import IssueEpicController from '@/actions/App/Http/Controllers/IssueEpicController'
import IssueSprintController from '@/actions/App/Http/Controllers/IssueSprintController'
import IssueStatusController from '@/actions/App/Http/Controllers/IssueStatusController'
import SprintActivationController from '@/actions/App/Http/Controllers/SprintActivationController'
import SprintCompletionController from '@/actions/App/Http/Controllers/SprintCompletionController'
import SprintController from '@/actions/App/Http/Controllers/SprintController'
import ViewOnlyBadge from '@/components/access/view-only-badge'
import BacklogRow from '@/components/backlog/backlog-row'
import BacklogSection from '@/components/backlog/backlog-section'
import BulkBar from '@/components/backlog/bulk-bar'
import FilterControls, { emptyFilters, matchesFilters } from '@/components/board/filter-controls'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import SprintMenu from '@/components/board/sprint-menu'
import type { Can, Column, Epic, Filters, Issue, IssueDetail, Person, Sprint } from '@/components/board/types'
import EpicDialog from '@/components/epic/epic-dialog'
import EpicPanel from '@/components/epic/epic-panel'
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
    epics: Epic[]
    issue: IssueDetail | null
}

const options = { preserveScroll: true, preserveState: true }
const categories: Column['category'][] = ['todo', 'in_progress', 'done']

const panelKey = 'backlog-epics'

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
    const [filters, setFilters] = useState<Filters>(emptyFilters)
    const [panel, setPanel] = useState(() => globalThis.localStorage?.getItem(panelKey) !== 'hidden')
    const [epicOpen, setEpicOpen] = useState<number | 'new' | null>(null)
    const [epicDropOn, setEpicDropOn] = useState<number | 'none' | null>(null)
    const [createdEpic, setCreatedEpic] = useState<string | null>(null)
    const [selected, setSelected] = useState<Set<number>>(new Set())
    const [lastChecked, setLastChecked] = useState<number | null>(null)
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
    const [creating, setCreating] = useState<string | null>(null)
    const [dragging, setDragging] = useState<number[]>([])
    const [dropOn, setDropOn] = useState<string | null>(null)

    if (typeof filters.epic === 'number' && !props.epics.some((epic) => epic.id === filters.epic)) {
        setFilters({ ...filters, epic: null })
    }

    if (createdEpic !== null) {
        setCreatedEpic(null)
        setEpicOpen(props.epics.find((epic) => epic.name === createdEpic)?.id ?? null)
    }

    if (typeof epicOpen === 'number' && !props.epics.some((epic) => epic.id === epicOpen)) {
        setEpicOpen(null)
    }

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

    const assignEpic = (moving: number[], epic: number | null) => {
        setIssues(issues.map((issue) => (moving.includes(issue.id) ? { ...issue, epic_id: epic } : issue)))
        router.put(IssueEpicController.update(props.project.id).url, { issues: moving, epic_id: epic }, options)
    }

    const togglePanel = (show: boolean) => {
        setPanel(show)
        globalThis.localStorage?.setItem(panelKey, show ? 'shown' : 'hidden')
    }

    const epicOf = (id: number | null) => props.epics.find((epic) => epic.id === id)
    const filteredEpic = typeof filters.epic === 'number' ? epicOf(filters.epic) : undefined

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
            {
                column_id: props.columns[0]?.id,
                title,
                type: 'task',
                assignee_id: null,
                sprint_id: sprint?.id ?? null,
                epic_id: filteredEpic?.id ?? null,
            },
            options,
        )
    }

    return (
        <>
            <Head title={t(':name backlog', { name: props.project.name })} />

            <ProjectTabs projectId={props.project.id} current="Backlog" canManage={props.can.manage} />

            <div className="mt-3 flex flex-wrap items-center gap-2 pb-1.5">
                {!panel && (
                    <button
                        type="button"
                        onClick={() => togglePanel(true)}
                        aria-expanded={false}
                        className={buttonClass}
                        data-test="epics-toggle"
                    >
                        {t('Epics')}
                    </button>
                )}
                <FilterControls
                    epics={props.epics}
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

            <div className="@container relative -mx-[max(16px,3vw)] min-h-0 flex-1 overflow-auto px-[max(16px,3vw)] pt-3.5 pb-6">
                <div
                    className={cn(
                        panel && 'grid gap-4 @min-[1000px]:grid-cols-[260px_minmax(0,1fr)] @min-[1000px]:items-start',
                    )}
                >
                    {panel && (
                        <EpicPanel
                            epics={props.epics}
                            issues={issues}
                            category={category}
                            filter={filters.epic}
                            canEdit={props.can.contribute}
                            dragging={dragging.length > 0}
                            dropOn={epicDropOn}
                            onFilter={(epic) => setFilters({ ...filters, epic })}
                            onOpen={(epic) => setEpicOpen(epic.id)}
                            onCreate={() => setEpicOpen('new')}
                            onHide={() => togglePanel(false)}
                            onDropOn={setEpicDropOn}
                            onDrop={(epic) => {
                                assignEpic(dragging, epic)
                                setDragging([])
                                setDropOn(null)
                                setEpicDropOn(null)
                            }}
                        />
                    )}
                    <div className="min-w-0">
                        {filteredEpic && (
                            <p
                                className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"
                                data-test="epic-filter-chip"
                            >
                                {t('Epic:')} <b className="font-semibold text-foreground">{filteredEpic.name}</b>
                                <button
                                    type="button"
                                    onClick={() => setFilters({ ...filters, epic: null })}
                                    aria-label={t('Clear epic filter')}
                                    className="size-6 rounded-md text-base/none hover:bg-column"
                                >
                                    ×
                                </button>
                            </p>
                        )}
                        {sections.map((sprint) => {
                            const key = sectionKey(sprint)
                            const all = issues.filter((issue) => issue.sprint_id === (sprint?.id ?? null))
                            const visible = all.filter((issue) => matchesFilters(issue, filters, props.epics))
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

                                        visible.forEach((issue) =>
                                            everything ? next.delete(issue.id) : next.add(issue.id),
                                        )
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
                                                  assignee={props.people.find(
                                                      (person) => person.id === issue.assignee_id,
                                                  )}
                                                  epic={epicOf(issue.epic_id)}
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
                                                      setEpicDropOn(null)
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
                                epics={props.epics}
                                onMove={(sprint) => {
                                    moveIssues(ids, sprint, null)
                                    setSelected(new Set())
                                }}
                                onStatus={(column) => changeStatus(ids, column)}
                                onAssign={assign}
                                onEpic={(epic) => {
                                    assignEpic(ids, epic)
                                    setSelected(new Set())
                                }}
                                onDelete={props.can.manage ? remove : null}
                                onClear={() => setSelected(new Set())}
                            />
                        )}
                    </div>
                </div>
            </div>

            {(detail.issue || detail.creating) && props.columns[0] && (
                <IssueDialog
                    key={detail.issue?.key ?? 'new'}
                    project={props.project}
                    issue={detail.issue}
                    defaults={{
                        column_id: props.columns[0].id,
                        sprint_id: active?.id ?? null,
                        epic_id: filteredEpic?.id ?? null,
                    }}
                    columns={props.columns}
                    people={props.people}
                    epics={props.epics}
                    onOpenEpic={(epic) => setEpicOpen(epic.id)}
                    sprints={props.sprints}
                    can={props.can}
                    onClose={detail.close}
                />
            )}

            {epicOpen !== null && (
                <EpicDialog
                    key={epicOpen}
                    projectId={props.project.id}
                    epic={epicOpen === 'new' ? null : (epicOf(epicOpen) ?? null)}
                    issues={issues}
                    columns={props.columns}
                    can={props.can}
                    onClose={() => setEpicOpen(null)}
                    onCreated={setCreatedEpic}
                    onOpenIssue={(key) => {
                        setEpicOpen(null)
                        detail.open(key)
                    }}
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
