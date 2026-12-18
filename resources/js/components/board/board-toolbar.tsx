import { Search } from 'lucide-react'

import { issueTypes, priorityOptions } from '@/components/board/icons'
import Menu, { buttonClass, menuHeadingClass, menuItemClass } from '@/components/board/menu'
import type { Column, Filters, Issue, Person } from '@/components/board/types'
import PersonAvatar from '@/components/person-avatar'
import { cn } from '@/lib/utils'

type Props = {
    filters: Filters
    people: Person[]
    columns: Column[]
    issues: Issue[]
    onFiltersChange: (filters: Filters) => void
    onCreate: () => void
    onEditColumn: (column: Column | null) => void
    onMoveColumn: (column: Column, offset: -1 | 1) => void
}

const icon = 'size-4 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]'
const selectClass =
    'mt-1 block h-10 w-full rounded-md border border-border bg-background px-2.5 text-base text-foreground focus:border-link focus:outline-0'

export default function BoardToolbar({
    filters,
    people,
    columns,
    issues,
    onFiltersChange,
    onCreate,
    onEditColumn,
    onMoveColumn,
}: Readonly<Props>) {
    const active = (filters.type ? 1 : 0) + (filters.priority ? 1 : 0)
    const points = columns.map((column) => ({
        column,
        total: issues
            .filter((issue) => issue.column_id === column.id)
            .reduce((sum, issue) => sum + (issue.points ?? 0), 0),
    }))
    const most = Math.max(1, ...points.map((entry) => entry.total))

    const togglePerson = (id: number | null) => {
        const next = new Set(filters.people)

        if (next.has(id)) {
            next.delete(id)
        } else {
            next.add(id)
        }

        onFiltersChange({ ...filters, people: next })
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <label className="relative flex items-center text-muted-foreground">
                <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 size-4" />
                <input
                    type="search"
                    value={filters.query}
                    onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })}
                    placeholder="Search board"
                    aria-label="Search board"
                    className="h-9.5 w-50 rounded-md border border-border bg-background pr-2.5 pl-8 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0"
                />
            </label>

            <div className="flex pl-1">
                {[null, ...people.map((person) => person.id)].map((id) => {
                    const person = people.find((candidate) => candidate.id === id)
                    const selected = filters.people.has(id)

                    return (
                        <button
                            key={id ?? 'unassigned'}
                            type="button"
                            aria-pressed={selected}
                            aria-label={person?.name ?? 'Unassigned'}
                            title={person?.name ?? 'Unassigned'}
                            onClick={() => togglePerson(id)}
                            className="relative -ml-2.5 grid h-9.5 w-8.5 place-items-center rounded-full first:ml-0 hover:z-2 hover:-translate-y-0.5 aria-pressed:z-1"
                            data-test={`filter-person-${id ?? 'none'}`}
                        >
                            <PersonAvatar
                                person={person}
                                className={cn(
                                    selected && 'shadow-[0_0_0_2px_var(--link)]',
                                    filters.people.size > 0 && !selected && 'opacity-40',
                                )}
                            />
                        </button>
                    )
                })}
            </div>

            <Menu
                label="Filter"
                trigger={
                    <>
                        <svg viewBox="0 0 16 16" className={icon} aria-hidden="true">
                            <path d="M2 4h12M4.5 8h7M7 12h2" />
                        </svg>
                        Filter
                        {active > 0 && (
                            <span className="rounded-[9px] bg-primary px-1.5 text-xs/4.5 text-white">{active}</span>
                        )}
                    </>
                }
            >
                <label className="block px-2 py-1.5 text-[13px] font-medium text-muted-foreground">
                    Type
                    <select
                        value={filters.type}
                        onChange={(event) =>
                            onFiltersChange({ ...filters, type: event.target.value as Filters['type'] })
                        }
                        className={selectClass}
                    >
                        <option value="">All</option>
                        {issueTypes.map((type) => (
                            <option key={type.value} value={type.value}>
                                {type.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block px-2 py-1.5 text-[13px] font-medium text-muted-foreground">
                    Priority
                    <select
                        value={filters.priority}
                        onChange={(event) =>
                            onFiltersChange({ ...filters, priority: event.target.value as Filters['priority'] })
                        }
                        className={selectClass}
                    >
                        <option value="">All</option>
                        {priorityOptions.map((priority) => (
                            <option key={priority.value} value={priority.value}>
                                {priority.name}
                            </option>
                        ))}
                    </select>
                </label>
                <button
                    type="button"
                    className={menuItemClass}
                    onClick={() =>
                        onFiltersChange({ ...filters, query: '', people: new Set(), type: '', priority: '' })
                    }
                >
                    Clear filters
                </button>
            </Menu>

            <Menu
                label="Group"
                trigger={
                    <>
                        <svg viewBox="0 0 16 16" className={icon} aria-hidden="true">
                            <path d="M8 2 14 5 8 8 2 5z" />
                            <path d="M2 8l6 3 6-3M2 11l6 3 6-3" />
                        </svg>
                        Group
                    </>
                }
                test="group-menu"
            >
                {(close) => (
                    <>
                        <p className={menuHeadingClass}>Group by</p>
                        {[
                            { lanes: false, name: 'None' },
                            { lanes: true, name: 'Assignee' },
                        ].map((option) => (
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
                                {option.name}
                            </button>
                        ))}
                    </>
                )}
            </Menu>

            <span className="flex-1" />

            <button
                type="button"
                onClick={onCreate}
                className={cn(
                    buttonClass,
                    'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                )}
                data-test="create-issue"
            >
                Create
            </button>

            <Menu
                label="Points report"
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
                <p className={menuHeadingClass}>Points by column</p>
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

            <Menu
                label="Configure columns"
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
                        <p className={menuHeadingClass}>Columns · drag headers or use the arrows to reorder</p>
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
                                        {column.wip_limit > 0 ? `WIP ${column.wip_limit}` : ''}
                                    </kbd>
                                </button>
                                {([-1, 1] as const).map((offset) => (
                                    <button
                                        key={offset}
                                        type="button"
                                        disabled={offset === -1 ? index === 0 : index === columns.length - 1}
                                        onClick={() => onMoveColumn(column, offset)}
                                        aria-label={`Move ${column.name} ${offset === -1 ? 'left' : 'right'}`}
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
                            + New column
                        </button>
                    </>
                )}
            </Menu>
        </div>
    )
}
