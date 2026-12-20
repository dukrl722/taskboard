import { shortDate } from '@/components/board/dates'
import type { Column, Epic, Filters, Issue } from '@/components/board/types'
import { EpicSquare } from '@/components/epic/epic-tag'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type EpicProgress = {
    total: number
    done: number
    started: number
    points: number
    donePoints: number
}

type Props = {
    epics: Epic[]
    issues: Issue[]
    category: (issue: Issue) => Column['category']
    filter: Filters['epic']
    canEdit: boolean
    dragging: boolean
    dropOn: number | 'none' | null
    onFilter: (epic: Filters['epic']) => void
    onOpen: (epic: Epic) => void
    onCreate: () => void
    onHide: () => void
    onDropOn: (epic: number | 'none' | null) => void
    onDrop: (epic: number | null) => void
}

export const epicProgress = (
    epic: number,
    issues: Issue[],
    category: (issue: Issue) => Column['category'],
): EpicProgress => {
    const mine = issues.filter((issue) => issue.epic_id === epic)
    const finished = mine.filter((issue) => category(issue) === 'done')

    return {
        total: mine.length,
        done: finished.length,
        started: mine.filter((issue) => category(issue) === 'in_progress').length,
        points: mine.reduce((sum, issue) => sum + (issue.points ?? 0), 0),
        donePoints: finished.reduce((sum, issue) => sum + (issue.points ?? 0), 0),
    }
}

export function EpicBar({ progress, className }: Readonly<{ progress: EpicProgress; className?: string }>) {
    const { t } = useTrans()
    const share = (count: number) => (progress.total > 0 ? `${(count / progress.total) * 100}%` : '0%')
    const label = t(':done done, :started in progress, :todo to do', {
        done: progress.done,
        started: progress.started,
        todo: progress.total - progress.done - progress.started,
    })

    return (
        <span title={label} className={cn('flex h-1.5 overflow-hidden rounded-full bg-border', className)}>
            <span className="sr-only">{label}</span>
            <span aria-hidden="true" className="h-full bg-[#3c8a7e]" style={{ width: share(progress.done) }} />
            <span aria-hidden="true" className="h-full bg-link" style={{ width: share(progress.started) }} />
        </span>
    )
}

export default function EpicPanel({
    epics,
    issues,
    category,
    filter,
    canEdit,
    dragging,
    dropOn,
    onFilter,
    onOpen,
    onCreate,
    onHide,
    onDropOn,
    onDrop,
}: Readonly<Props>) {
    const trans = useTrans()
    const { t } = trans
    const loose = issues.filter((issue) => issue.epic_id === null).length

    const target = (epic: number | null) => ({
        onDragOver: (event: React.DragEvent) => {
            if (dragging && canEdit) {
                event.preventDefault()
                onDropOn(epic ?? 'none')
            }
        },
        onDragLeave: () => onDropOn(null),
        onDrop: (event: React.DragEvent) => {
            if (dragging && canEdit) {
                event.preventDefault()
                onDrop(epic)
            }
        },
    })

    return (
        <aside
            aria-label={t('Epics')}
            className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-column @min-[1000px]:sticky @min-[1000px]:top-0 @min-[1000px]:max-h-full"
            data-test="epic-panel"
        >
            <div className="flex items-center gap-2 px-3 pt-2.5 pb-1.5">
                <h2 className="m-0 flex-1 text-[13px] font-semibold text-muted-foreground">{t('Epics')}</h2>
                <button
                    type="button"
                    onClick={onHide}
                    aria-label={t('Hide epics')}
                    title={t('Hide epics')}
                    className="size-7 rounded-md text-lg/none text-muted-foreground hover:bg-border"
                >
                    ×
                </button>
            </div>
            <ul className="m-0 grid min-h-0 list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-1.5 overflow-auto px-2 pb-2 @min-[1000px]:flex @min-[1000px]:flex-col">
                {epics.length === 0 && (
                    <li className="px-1.5 py-2 text-[13px] text-muted-foreground">
                        {t('Group related items under an epic to track a bigger goal.')}
                    </li>
                )}
                {epics.map((epic) => {
                    const progress = epicProgress(epic.id, issues, category)
                    const active = filter === epic.id

                    return (
                        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                        <li
                            key={epic.id}
                            {...target(epic.id)}
                            className={cn(
                                'rounded-md border border-transparent bg-card p-2 shadow-[0_1px_0_var(--border)]',
                                active && 'border-link',
                                dropOn === epic.id && 'bg-drop shadow-[0_0_0_2px_var(--link)]',
                            )}
                            data-test={`epic-${epic.id}`}
                        >
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => onFilter(active ? null : epic.id)}
                                    title={active ? t('Clear epic filter') : t('Show only this epic’s items')}
                                    className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold"
                                    data-test={`epic-filter-${epic.id}`}
                                >
                                    <EpicSquare color={epic.color} />
                                    <span className="min-w-0 flex-1 truncate">{epic.name}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onOpen(epic)}
                                    aria-label={t('Open epic :name', { name: epic.name })}
                                    className="shrink-0 rounded px-1 text-xs text-link hover:underline"
                                    data-test={`epic-open-${epic.id}`}
                                >
                                    {t('Details')}
                                </button>
                            </div>
                            <EpicBar progress={progress} className="my-2" />
                            <div className="flex flex-wrap gap-x-1.5 text-xs text-muted-foreground">
                                <span className="whitespace-nowrap">
                                    {t(':done of :total done', { done: progress.done, total: progress.total })}
                                </span>
                                {epic.due_on && (
                                    <span className="whitespace-nowrap">
                                        · {t('Due :date', { date: shortDate(epic.due_on, trans) })}
                                    </span>
                                )}
                            </div>
                        </li>
                    )
                })}
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
                <li
                    {...target(null)}
                    className={cn(
                        'self-start rounded-md border border-dashed border-border',
                        filter === 'none' && 'border-solid border-link',
                        dropOn === 'none' && 'bg-drop',
                    )}
                >
                    <button
                        type="button"
                        aria-pressed={filter === 'none'}
                        onClick={() => onFilter(filter === 'none' ? null : 'none')}
                        className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[13px] text-muted-foreground"
                        data-test="epic-filter-none"
                    >
                        <span className="flex-1">{t('Items without epic')}</span>
                        <span className="rounded-[10px] bg-background px-2 text-xs">{loose}</span>
                    </button>
                </li>
            </ul>
            {canEdit && (
                <button
                    type="button"
                    onClick={onCreate}
                    className="mx-2 mb-2 rounded-md p-2 text-left text-sm text-muted-foreground hover:bg-border hover:text-foreground"
                    data-test="epic-create"
                >
                    {t('+ Create epic')}
                </button>
            )}
        </aside>
    )
}
