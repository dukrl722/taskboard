import { buttonClass } from '@/components/board/menu'
import type { Column, Epic, Person, Sprint } from '@/components/board/types'
import NativeSelect from '@/components/native-select'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    count: number
    sprints: Sprint[]
    columns: Pick<Column, 'id' | 'name'>[]
    people: Person[]
    epics: Epic[]
    onMove: (sprint: number | null) => void
    onStatus: (column: number) => void
    onAssign: (person: number | null) => void
    onEpic: (epic: number | null) => void
    onDelete: (() => void) | null
    onClear: () => void
}

export default function BulkBar({
    count,
    sprints,
    columns,
    people,
    epics,
    onMove,
    onStatus,
    onAssign,
    onEpic,
    onDelete,
    onClear,
}: Readonly<Props>) {
    const { t } = useTrans()

    return (
        <fieldset
            aria-label={t('Bulk actions')}
            className="sticky bottom-3 z-5 mx-auto mt-1 flex w-fit max-w-full flex-wrap items-center gap-2 rounded-[10px] border border-border bg-card px-2.5 py-2 shadow-[0_10px_30px_rgb(5_12_30/0.3)]"
            data-test="bulk-bar"
        >
            <b className="px-1.5 text-sm">{t(':count selected', { count })}</b>
            <NativeSelect
                value=""
                aria-label={t('Move to')}
                compact
                className="w-auto"
                onChange={(event) => onMove(event.target.value === 'backlog' ? null : Number(event.target.value))}
                data-test="bulk-move"
            >
                <option value="">{t('Move to…')}</option>
                {sprints.map((sprint) => (
                    <option key={sprint.id} value={sprint.id}>
                        {sprint.name}
                    </option>
                ))}
                <option value="backlog">{t('Backlog')}</option>
            </NativeSelect>
            <NativeSelect
                value=""
                aria-label={t('Change status')}
                compact
                className="w-auto"
                onChange={(event) => onStatus(Number(event.target.value))}
            >
                <option value="">{t('Status…')}</option>
                {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                        {column.name}
                    </option>
                ))}
            </NativeSelect>
            <NativeSelect
                value=""
                aria-label={t('Change assignee')}
                compact
                className="w-auto"
                onChange={(event) => onAssign(event.target.value === 'none' ? null : Number(event.target.value))}
            >
                <option value="">{t('Assignee…')}</option>
                {people
                    .filter((person) => person.assignable)
                    .map((person) => (
                        <option key={person.id} value={person.id}>
                            {person.name}
                        </option>
                    ))}
                <option value="none">{t('Unassigned')}</option>
            </NativeSelect>
            {epics.length > 0 && (
                <NativeSelect
                    value=""
                    aria-label={t('Change epic')}
                    compact
                    className="w-auto"
                    onChange={(event) => onEpic(event.target.value === 'none' ? null : Number(event.target.value))}
                    data-test="bulk-epic"
                >
                    <option value="">{t('Epic…')}</option>
                    {epics.map((epic) => (
                        <option key={epic.id} value={epic.id}>
                            {epic.name}
                        </option>
                    ))}
                    <option value="none">{t('No epic')}</option>
                </NativeSelect>
            )}
            {onDelete && (
                <button
                    type="button"
                    onClick={onDelete}
                    className={cn(buttonClass, 'h-8.5 text-sm text-destructive')}
                    data-test="bulk-delete"
                >
                    {t('Delete')}
                </button>
            )}
            <button type="button" onClick={onClear} className={cn(buttonClass, 'h-8.5 text-sm')}>
                {t('Clear selection')}
            </button>
        </fieldset>
    )
}
