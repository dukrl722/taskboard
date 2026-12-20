import StatusSelect from '@/components/backlog/status-select'
import { Label, PriorityIcon, TypeIcon } from '@/components/board/icons'
import type { Column, Epic, Issue, Person } from '@/components/board/types'
import { EpicTag } from '@/components/epic/epic-tag'
import PersonAvatar from '@/components/person-avatar'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    issue: Issue
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    assignee: Person | undefined
    epic?: Epic
    selected: boolean
    dragging: boolean
    editable: boolean
    onSelect: (selected: boolean, range: boolean) => void
    onStatusChange: (column: number) => void
    onDragStart: (event: React.DragEvent) => void
    onDragEnd: () => void
    onOpen: () => void
}

export default function BacklogRow({
    issue,
    columns,
    assignee,
    epic,
    selected,
    dragging,
    editable,
    onSelect,
    onStatusChange,
    onDragStart,
    onDragEnd,
    onOpen,
}: Readonly<Props>) {
    const { t } = useTrans()

    return (
        // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
            draggable={editable}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            data-row={issue.id}
            data-test={`row-${issue.key}`}
            className={cn(
                'relative grid min-h-9 grid-cols-[16px_18px_70px_minmax(120px,1fr)_minmax(0,max-content)_150px_34px_18px_26px] items-center gap-2 border-b border-border bg-card px-3 py-1 text-[13px] last:border-b-0 hover:shadow-[0_0_0_1px_var(--link)] max-[600px]:grid-cols-[16px_18px_minmax(0,1fr)_110px_26px]',
                editable && 'cursor-grab',
                selected && 'bg-drop',
                dragging && 'opacity-40',
            )}
        >
            {editable ? (
                <input
                    type="checkbox"
                    className="check relative z-1"
                    checked={selected}
                    onChange={(event) => onSelect(event.target.checked, (event.nativeEvent as MouseEvent).shiftKey)}
                    aria-label={t('Select :key', { key: issue.key })}
                    data-test={`select-${issue.key}`}
                />
            ) : (
                <span />
            )}
            <TypeIcon type={issue.type} className="size-3.5" />
            <span className="text-[13px] text-muted-foreground max-[600px]:hidden">{issue.key}</span>
            <button
                type="button"
                onClick={onOpen}
                className="truncate text-left after:absolute after:inset-0 focus-visible:outline-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-link"
                data-test={`open-${issue.key}`}
            >
                {issue.title}
            </button>
            <span className="flex gap-1 overflow-hidden max-[600px]:hidden">
                {epic && <EpicTag epic={epic} className="text-[11px]/4" />}
                {issue.labels.map((label) => (
                    <Label key={label} label={label} className="px-1.5 text-[11px]/4" />
                ))}
            </span>
            <fieldset disabled={!editable} className="relative z-1 justify-self-start">
                <StatusSelect
                    label={t('Status of :key', { key: issue.key })}
                    value={issue.column_id}
                    columns={columns}
                    onChange={onStatusChange}
                />
            </fieldset>
            <span className="h-4 min-w-6 justify-self-center rounded-[3px] bg-points px-1.25 text-center text-[11px]/4 font-semibold text-foreground max-[600px]:hidden">
                {issue.points || '–'}
            </span>
            <span className="max-[600px]:hidden">
                <PriorityIcon priority={issue.priority} />
            </span>
            <PersonAvatar person={assignee} className="size-6 border-0 text-[11px]" />
        </div>
    )
}
