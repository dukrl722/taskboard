import { Head, Link, router } from '@inertiajs/react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import ColumnOrderController from '@/actions/App/Http/Controllers/ColumnOrderController'
import IssueController from '@/actions/App/Http/Controllers/IssueController'
import IssuePlacementController from '@/actions/App/Http/Controllers/IssuePlacementController'
import BoardToolbar from '@/components/board/board-toolbar'
import ColumnDialog from '@/components/board/column-dialog'
import { emptyFilters, matchesFilters } from '@/components/board/filter-controls'
import IssueCard from '@/components/board/issue-card'
import ProjectTabs from '@/components/board/project-tabs'
import QuickAdd from '@/components/board/quick-add'
import type {
    Can,
    Column,
    Epic,
    Filters,
    Issue,
    IssueDetail,
    IssueType,
    Lane,
    Person,
    Sprint,
} from '@/components/board/types'
import type { CodeHostValue } from '@/components/code-host/code-host-logo'
import { EpicSquare } from '@/components/epic/epic-tag'
import IssueDialog from '@/components/issue/issue-dialog'
import { useIssueDialog } from '@/components/issue/use-issue-dialog'
import PersonAvatar from '@/components/person-avatar'
import { useProjectUpdates } from '@/hooks/use-project-updates'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { show as backlog } from '@/routes/projects/backlog'
import { show } from '@/routes/projects/board'

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum' }
    can: Can
    sprint: Sprint | null
    columns: Column[]
    issues: Issue[]
    people: Person[]
    epics: Epic[]
    categories: { value: Column['category']; label: string }[]
    issue: IssueDetail | null
    codeHost: CodeHostValue | null
}

type Slot = { column: number; lane: string }

const insertBefore = (target: HTMLElement, clientY: number): number | null => {
    const cards = [...target.querySelectorAll<HTMLElement>('[data-issue]:not([data-dragging])')]
    const next = cards.find((card) => {
        const box = card.getBoundingClientRect()

        return clientY < box.top + box.height / 2
    })

    return next ? Number(next.dataset.issue) : null
}

export default function Board(props: Readonly<Props>) {
    useProjectUpdates(props.project.id)
    const { t, choice } = useTrans()
    const [source, setSource] = useState({ columns: props.columns, issues: props.issues })
    const [columns, setColumns] = useState(props.columns)
    const [issues, setIssues] = useState(props.issues)
    const [filters, setFilters] = useState<Filters>(emptyFilters)
    const [quickAdd, setQuickAdd] = useState<Slot | null>(null)
    const [quickType, setQuickType] = useState<IssueType>('task')
    const [quickAssignee, setQuickAssignee] = useState<number | null>(null)
    const [quickEpic, setQuickEpic] = useState<number | null>(null)
    const [editing, setEditing] = useState<Column | null | undefined>(undefined)
    const detail = useIssueDialog(props.issue)
    const [dragIssue, setDragIssue] = useState<number | null>(null)
    const [dropAt, setDropAt] = useState<(Slot & { before: number | null }) | null>(null)
    const [dragColumn, setDragColumn] = useState<number | null>(null)
    const [columnDropAt, setColumnDropAt] = useState<{ column: number; right: boolean } | null>(null)

    if (source.columns !== props.columns || source.issues !== props.issues) {
        setSource({ columns: props.columns, issues: props.issues })
        setColumns(props.columns)
        setIssues(props.issues)
    }

    const involved = props.people.filter(
        (person) => person.assignable || issues.some((issue) => issue.assignee_id === person.id),
    )
    const lanes: Lane[] =
        filters.lanes === 'assignee'
            ? [
                  ...involved.map((person) => ({ key: String(person.id), assignee: person.id, name: person.name })),
                  { key: 'null', assignee: null, name: t('Unassigned') },
              ]
            : filters.lanes === 'epic'
              ? [
                    ...props.epics.map((epic) => ({ key: `epic-${epic.id}`, epic: epic.id, name: epic.name })),
                    { key: 'epic-none', epic: null, name: t('No epic') },
                ]
              : [{ key: 'all' }]
    const visible = issues.filter((issue) => matchesFilters(issue, filters, props.epics))
    const epicOf = (id: number | null) => props.epics.find((epic) => epic.id === id)
    const person = (id: number | null) => props.people.find((candidate) => candidate.id === id)
    const closeQuickAdd = useCallback(() => setQuickAdd(null), [])

    const openQuickAdd = (column: number, lane: Lane) => {
        setQuickType('task')
        setQuickAssignee(lane.assignee ?? null)
        setQuickEpic(lane.epic !== undefined ? lane.epic : typeof filters.epic === 'number' ? filters.epic : null)
        setQuickAdd({ column, lane: lane.key })
    }

    const createIssue = (column: number, title: string, done: () => void) => {
        router.post(
            IssueController.store(props.project.id).url,
            {
                column_id: column,
                title,
                type: quickType,
                assignee_id: quickAssignee,
                epic_id: quickEpic,
                sprint_id: props.sprint?.id ?? null,
            },
            { preserveScroll: true, preserveState: true, onSuccess: done },
        )
    }

    const moveIssue = (id: number, column: Column, lane: Lane, before: number | null) => {
        const issue = issues.find((candidate) => candidate.id === id)

        if (!issue || before === id) {
            return
        }

        const moved = {
            ...issue,
            column_id: column.id,
            assignee_id: lane.assignee === undefined ? issue.assignee_id : lane.assignee,
            epic_id: lane.epic === undefined ? issue.epic_id : lane.epic,
        }
        const rest = issues.filter((candidate) => candidate.id !== id)
        const target = before === null ? -1 : rest.findIndex((candidate) => candidate.id === before)
        const position =
            target >= 0
                ? target
                : rest.findLastIndex((candidate) => candidate.column_id === column.id) + 1 || rest.length

        setIssues([...rest.slice(0, position), moved, ...rest.slice(position)])

        const count = rest.filter((candidate) => candidate.column_id === column.id).length + 1

        if (issue.column_id !== column.id && column.wip_limit > 0 && count > column.wip_limit) {
            toast(
                t('“:name” is over its WIP limit (:count/:limit)', {
                    name: column.name,
                    count,
                    limit: column.wip_limit,
                }),
            )
        }

        router.put(
            IssuePlacementController.update({ project: props.project.id, issue: id }).url,
            {
                column_id: column.id,
                before_id: before,
                ...(lane.assignee === undefined ? {} : { assignee_id: lane.assignee }),
                ...(lane.epic === undefined || lane.epic === issue.epic_id ? {} : { epic_id: lane.epic }),
            },
            { preserveScroll: true, preserveState: true },
        )
    }

    const saveColumnOrder = (next: Column[]) => {
        setColumns(next)
        router.put(
            ColumnOrderController.update(props.project.id).url,
            { columns: next.map((column) => column.id) },
            { preserveScroll: true, preserveState: true },
        )
    }

    const moveColumn = (column: Column, offset: -1 | 1) => {
        const from = columns.indexOf(column)
        const next = [...columns]

        next.splice(from, 1)
        next.splice(from + offset, 0, column)
        saveColumnOrder(next)
    }

    const dropColumn = (target: number, right: boolean) => {
        const moving = columns.find((column) => column.id === dragColumn)

        if (!moving || target === moving.id) {
            return
        }

        const next = columns.filter((column) => column !== moving)
        const at = next.findIndex((column) => column.id === target) + (right ? 1 : 0)

        next.splice(at, 0, moving)
        saveColumnOrder(next)
    }

    const endDrag = () => {
        setDragIssue(null)
        setDropAt(null)
        setDragColumn(null)
        setColumnDropAt(null)
    }

    const columnSide = (event: React.DragEvent, column: number) => {
        const header = document.querySelector(`[data-column-header="${column}"]`)
        const box = header?.getBoundingClientRect()

        return box ? event.clientX > box.left + box.width / 2 : false
    }

    const [beforeBacklog, afterBacklog] = t('No active sprint. Start one from the :backlog tab.').split(':backlog')

    return (
        <>
            <Head title={t(':name board', { name: props.project.name })} />

            <ProjectTabs projectId={props.project.id} current="Board" canManage={props.can.manage} />

            <div className="mt-3 pb-1.5">
                <BoardToolbar
                    filters={filters}
                    people={involved}
                    epics={props.epics}
                    sprint={props.sprint}
                    projectId={props.project.id}
                    kanban={props.project.template === 'kanban'}
                    columns={columns}
                    issues={issues}
                    can={props.can}
                    onFiltersChange={setFilters}
                    onCreate={detail.create}
                    onEditColumn={setEditing}
                    onMoveColumn={moveColumn}
                />
            </div>

            <div className="relative -mx-[max(16px,3vw)] min-h-0 flex-1 overflow-auto px-[max(16px,3vw)] pt-3.5 pb-6">
                <div
                    className="grid w-max items-start gap-x-3"
                    style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(260px, 290px))` }}
                    data-test="board"
                >
                    {columns.map((column) => {
                        const count = issues.filter((issue) => issue.column_id === column.id).length
                        const over = column.wip_limit > 0 && count > column.wip_limit
                        const marker = columnDropAt?.column === column.id && dragColumn !== column.id

                        return (
                            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
                            <div
                                key={column.id}
                                draggable={props.can.manage}
                                title={props.can.manage ? t('Drag to reorder') : undefined}
                                data-column-header={column.id}
                                onDragStart={(event) => {
                                    event.dataTransfer.effectAllowed = 'move'
                                    setDragColumn(column.id)
                                }}
                                onDragEnd={endDrag}
                                onDragOver={(event) => {
                                    if (dragColumn !== null) {
                                        event.preventDefault()
                                        setColumnDropAt({ column: column.id, right: columnSide(event, column.id) })
                                    }
                                }}
                                onDrop={(event) => {
                                    if (dragColumn !== null) {
                                        event.preventDefault()
                                        dropColumn(column.id, columnSide(event, column.id))
                                        endDrag()
                                    }
                                }}
                                className={cn(
                                    'sticky -top-3.5 z-2 flex items-center gap-2 rounded-t-lg bg-column py-2.5 pr-2 pb-1.5 pl-3',
                                    props.can.manage && 'cursor-grab',
                                    dragColumn === column.id && 'opacity-50',
                                    over && 'shadow-[inset_0_3px_0_var(--destructive)]',
                                    marker && columnDropAt.right && 'shadow-[inset_-3px_0_0_var(--link)]',
                                    marker && !columnDropAt.right && 'shadow-[inset_3px_0_0_var(--link)]',
                                )}
                                data-test={`column-${column.id}`}
                            >
                                <h2 className="m-0 flex-1 text-[13px] font-semibold text-muted-foreground">
                                    {column.name}
                                </h2>
                                <span
                                    title={
                                        column.wip_limit > 0
                                            ? t('WIP limit :limit', { limit: column.wip_limit })
                                            : undefined
                                    }
                                    className={cn(
                                        'rounded-[10px] bg-background px-2 text-[13px] text-muted-foreground',
                                        over && 'bg-destructive text-white',
                                    )}
                                >
                                    {count}
                                    {column.wip_limit > 0 && `/${column.wip_limit}`}
                                </span>
                                {props.can.manage && (
                                    <button
                                        type="button"
                                        onClick={() => setEditing(column)}
                                        aria-label={t(':name column options', { name: column.name })}
                                        className="size-8 rounded-md text-lg/none text-muted-foreground hover:bg-border"
                                    >
                                        ⋯
                                    </button>
                                )}
                            </div>
                        )
                    })}

                    {lanes.map((lane, laneIndex) => {
                        const key = lane.key
                        const last = laneIndex === lanes.length - 1
                        const inLane = visible.filter(
                            (issue) =>
                                (lane.assignee === undefined || issue.assignee_id === lane.assignee) &&
                                (lane.epic === undefined || issue.epic_id === lane.epic),
                        )
                        const laneEpic = lane.epic === undefined ? undefined : epicOf(lane.epic)

                        return [
                            key !== 'all' && (
                                <div
                                    key={`lane-${key}`}
                                    className="col-span-full flex items-center gap-2 px-1 pt-4 pb-2 text-sm font-semibold"
                                    data-test={`lane-${key}`}
                                >
                                    {lane.epic === undefined ? (
                                        <PersonAvatar person={person(lane.assignee ?? null)} />
                                    ) : laneEpic ? (
                                        <EpicSquare color={laneEpic.color} className="size-3.5" />
                                    ) : (
                                        <span className="inline-block size-3.5 rounded-[3px] border border-dashed border-muted-foreground" />
                                    )}{' '}
                                    {lane.name}{' '}
                                    <span className="font-normal text-muted-foreground">
                                        {choice(':count item', ':count items', inLane.length)}
                                    </span>
                                </div>
                            ),
                            ...columns.map((column) => {
                                const cards = inLane.filter((issue) => issue.column_id === column.id)
                                const target = dropAt?.column === column.id && dropAt.lane === key ? dropAt : null
                                const placeholder = <div key="placeholder" className="h-1.5 rounded-[3px] bg-link" />

                                return (
                                    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
                                    <div
                                        key={`${key}-${column.id}`}
                                        onDragOver={(event) => {
                                            if (dragIssue === null) {
                                                return
                                            }

                                            event.preventDefault()
                                            const before = insertBefore(event.currentTarget, event.clientY)

                                            if (target?.before !== before || target === null) {
                                                setDropAt({ column: column.id, lane: key, before })
                                            }
                                        }}
                                        onDrop={(event) => {
                                            if (dragIssue === null) {
                                                return
                                            }

                                            event.preventDefault()
                                            moveIssue(
                                                dragIssue,
                                                column,
                                                lane,
                                                insertBefore(event.currentTarget, event.clientY),
                                            )
                                            endDrag()
                                        }}
                                        className={cn(
                                            'flex min-h-15 flex-col gap-2 bg-column px-2 pt-1 pb-2',
                                            last && 'rounded-b-lg',
                                            target && 'bg-drop',
                                        )}
                                        data-test={`cell-${key}-${column.id}`}
                                    >
                                        {cards.flatMap((issue) => [
                                            target?.before === issue.id && placeholder,
                                            <IssueCard
                                                key={issue.id}
                                                issue={issue}
                                                codeHost={props.codeHost}
                                                assignee={person(issue.assignee_id)}
                                                epic={epicOf(issue.epic_id)}
                                                dragging={dragIssue === issue.id}
                                                draggable={props.can.contribute}
                                                onDragStart={(event) => {
                                                    event.stopPropagation()
                                                    event.dataTransfer.effectAllowed = 'move'
                                                    event.currentTarget.setAttribute('data-dragging', '')
                                                    setDragIssue(issue.id)
                                                }}
                                                onDragEnd={endDrag}
                                                onOpen={() => detail.open(issue.key)}
                                            />,
                                        ])}
                                        {target?.before === null && placeholder}
                                        {quickAdd?.column === column.id && quickAdd.lane === key ? (
                                            <QuickAdd
                                                people={props.people}
                                                type={quickType}
                                                assignee={quickAssignee}
                                                onTypeChange={setQuickType}
                                                onAssigneeChange={setQuickAssignee}
                                                onSubmit={(title, done) => createIssue(column.id, title, done)}
                                                onClose={closeQuickAdd}
                                            />
                                        ) : (
                                            props.can.contribute && (
                                                <button
                                                    type="button"
                                                    onClick={() => openQuickAdd(column.id, lane)}
                                                    className="min-h-10 rounded-md p-2 text-left text-muted-foreground hover:bg-border hover:text-foreground"
                                                    data-test={`add-item-${key}-${column.id}`}
                                                >
                                                    + {t('Add item')}
                                                </button>
                                            )
                                        )}
                                    </div>
                                )
                            }),
                        ]
                    })}
                    {!props.sprint && props.project.template === 'scrum' && (
                        <p className="col-span-full px-1 py-5 text-muted-foreground">
                            {beforeBacklog}
                            <Link href={backlog(props.project.id)} className="text-link">
                                {t('Backlog')}
                            </Link>
                            {afterBacklog}
                        </p>
                    )}
                </div>
            </div>

            {editing !== undefined && (
                <ColumnDialog
                    key={editing?.id ?? 'new'}
                    projectId={props.project.id}
                    column={editing}
                    categories={props.categories}
                    onClose={() => setEditing(undefined)}
                />
            )}

            {(detail.issue || detail.creating) && columns[0] && (
                <IssueDialog
                    key={detail.issue?.key ?? 'new'}
                    project={props.project}
                    issue={detail.issue}
                    can={props.can}
                    defaults={{ column_id: columns[0].id, sprint_id: props.sprint?.id ?? null }}
                    columns={columns}
                    people={props.people}
                    epics={props.epics}
                    sprints={props.sprint ? [{ ...props.sprint, status: 'active' }] : []}
                    onClose={detail.close}
                />
            )}
        </>
    )
}

Board.layout = (props: Props) => ({
    fill: true,
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: show(props.project.id) },
    ],
})
