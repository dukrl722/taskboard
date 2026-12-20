import ViewOnlyBadge from '@/components/access/view-only-badge'
import FilterControls, { toolbarIcon as icon } from '@/components/board/filter-controls'
import Menu, { buttonClass, menuHeadingClass, menuItemClass } from '@/components/board/menu'
import SprintMenu from '@/components/board/sprint-menu'
import type { Can, Column, Epic, Filters, Issue, Person, Sprint } from '@/components/board/types'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    filters: Filters
    people: Person[]
    epics: Epic[]
    sprint: Sprint | null
    projectId: number
    kanban: boolean
    columns: Column[]
    issues: Issue[]
    can: Can
    onFiltersChange: (filters: Filters) => void
    onCreate: () => void
    onEditColumn: (column: Column | null) => void
    onMoveColumn: (column: Column, offset: -1 | 1) => void
}

export default function BoardToolbar({
    filters,
    people,
    epics,
    sprint,
    projectId,
    kanban,
    columns,
    issues,
    can,
    onFiltersChange,
    onCreate,
    onEditColumn,
    onMoveColumn,
}: Readonly<Props>) {
    const { t } = useTrans()
    const points = columns.map((column) => ({
        column,
        total: issues
            .filter((issue) => issue.column_id === column.id)
            .reduce((sum, issue) => sum + (issue.points ?? 0), 0),
    }))
    const most = Math.max(1, ...points.map((entry) => entry.total))
    const groups: { lanes: Filters['lanes']; name: string }[] = [
        { lanes: 'none', name: 'None' },
        { lanes: 'assignee', name: 'Assignee' },
        ...(epics.length > 0 ? [{ lanes: 'epic' as const, name: 'Epic' }] : []),
    ]

    return (
        <div className="flex flex-wrap items-center gap-2">
            <FilterControls filters={filters} people={people} epics={epics} onFiltersChange={onFiltersChange} />

            <Menu
                label={t('Group')}
                trigger={
                    <>
                        <svg viewBox="0 0 16 16" className={icon} aria-hidden="true">
                            <path d="M8 2 14 5 8 8 2 5z" />
                            <path d="M2 8l6 3 6-3M2 11l6 3 6-3" />
                        </svg>
                        {t('Group')}
                    </>
                }
                test="group-menu"
            >
                {(close) => (
                    <>
                        <p className={menuHeadingClass}>{t('Group by')}</p>
                        {groups.map((option) => (
                            <button
                                key={option.name}
                                type="button"
                                className={menuItemClass}
                                aria-pressed={filters.lanes === option.lanes}
                                onClick={() => {
                                    onFiltersChange({ ...filters, lanes: option.lanes })
                                    close()
                                }}
                            >
                                {t(option.name)}
                            </button>
                        ))}
                    </>
                )}
            </Menu>

            <span className="flex-1" />

            {can.contribute ? (
                <button
                    type="button"
                    onClick={onCreate}
                    className={cn(
                        buttonClass,
                        'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                    )}
                    data-test="create-issue"
                >
                    {t('Create')}
                </button>
            ) : (
                <ViewOnlyBadge />
            )}

            <SprintMenu sprint={sprint} projectId={projectId} kanban={kanban} columns={columns} issues={issues} />

            <Menu
                label={t('Points report')}
                iconOnly
                align="right"
                wide
                trigger={
                    <svg viewBox="0 0 16 16" className={icon} aria-hidden="true">
                        <path d="M2 13l4-5 3 3 5-7" />
                        <path d="M2 2v12h12" />
                    </svg>
                }
            >
                <p className={menuHeadingClass}>{t('Points by column')}</p>
                {points.map(({ column, total }) => (
                    <div
                        key={column.id}
                        className="grid grid-cols-[96px_minmax(0,1fr)_28px] items-center gap-2 px-2 py-1 text-[13px]"
                    >
                        <span className="truncate text-muted-foreground">{column.name}</span>
                        <i
                            className="block h-2.5 min-w-0.5 rounded-[5px] bg-link"
                            style={{ width: `${(total / most) * 100}%` }}
                        />
                        <b className="text-right">{total}</b>
                    </div>
                ))}
            </Menu>

            {can.manage && (
                <Menu
                    label={t('Configure columns')}
                    iconOnly
                    align="right"
                    wide
                    test="columns-menu"
                    trigger={
                        <svg viewBox="0 0 16 16" className={icon} aria-hidden="true">
                            <path d="M2 4h7M12 4h2M2 12h2M7 12h7" />
                            <circle cx="10.5" cy="4" r="1.5" />
                            <circle cx="5.5" cy="12" r="1.5" />
                        </svg>
                    }
                >
                    {(close) => (
                        <>
                            <p className={menuHeadingClass}>
                                {t('Columns · drag headers or use the arrows to reorder')}
                            </p>
                            {columns.map((column, index) => (
                                <div key={column.id} className="flex items-center gap-0.5">
                                    <button
                                        type="button"
                                        className={cn(menuItemClass, 'flex-1')}
                                        onClick={() => {
                                            close()
                                            onEditColumn(column)
                                        }}
                                    >
                                        {column.name}
                                        <kbd className="ml-auto font-sans text-xs text-muted-foreground">
                                            {column.wip_limit > 0 ? t('WIP :limit', { limit: column.wip_limit }) : ''}
                                        </kbd>
                                    </button>
                                    {([-1, 1] as const).map((offset) => (
                                        <button
                                            key={offset}
                                            type="button"
                                            disabled={offset === -1 ? index === 0 : index === columns.length - 1}
                                            onClick={() => onMoveColumn(column, offset)}
                                            aria-label={t(offset === -1 ? 'Move :name left' : 'Move :name right', {
                                                name: column.name,
                                            })}
                                            className="size-8 shrink-0 rounded-md text-[15px] text-muted-foreground hover:enabled:bg-column hover:enabled:text-foreground disabled:cursor-default disabled:opacity-30"
                                        >
                                            {offset === -1 ? '←' : '→'}
                                        </button>
                                    ))}
                                </div>
                            ))}
                            <button
                                type="button"
                                className={menuItemClass}
                                onClick={() => {
                                    close()
                                    onEditColumn(null)
                                }}
                                data-test="new-column"
                            >
                                {t('+ New column')}
                            </button>
                        </>
                    )}
                </Menu>
            )}
        </div>
    )
}
