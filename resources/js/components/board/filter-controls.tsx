import { Search } from 'lucide-react'

import { issueTypes, priorityOptions } from '@/components/board/icons'
import Menu, { menuItemClass } from '@/components/board/menu'
import type { Epic, Filters, Issue, Person } from '@/components/board/types'
import { matchesEpic } from '@/components/epic/epic-tag'
import PersonAvatar from '@/components/person-avatar'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    filters: Filters
    people: Person[]
    epics: Epic[]
    onFiltersChange: (filters: Filters) => void
}

export const emptyFilters: Filters = {
    query: '',
    people: new Set(),
    type: '',
    priority: '',
    epic: null,
    lanes: 'none',
}

export const matchesFilters = (issue: Issue, filters: Filters, epics: Epic[]): boolean => {
    const query = filters.query.trim().toLowerCase()
    const epic = epics.find((candidate) => candidate.id === issue.epic_id)?.name ?? ''

    return (
        (filters.people.size === 0 || filters.people.has(issue.assignee_id)) &&
        (filters.type === '' || issue.type === filters.type) &&
        (filters.priority === '' || String(issue.priority) === filters.priority) &&
        matchesEpic(issue, filters.epic) &&
        (query === '' || `${issue.title} ${issue.key} ${issue.labels.join(' ')} ${epic}`.toLowerCase().includes(query))
    )
}

export const toolbarIcon = 'size-4 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]'
const icon = toolbarIcon
const selectClass =
    'mt-1 block h-10 w-full rounded-md border border-border bg-background px-2.5 text-base text-foreground focus:border-link focus:outline-0'

export default function FilterControls({ filters, people, epics, onFiltersChange }: Readonly<Props>) {
    const { t } = useTrans()
    const active = (filters.type ? 1 : 0) + (filters.priority ? 1 : 0) + (filters.epic === null ? 0 : 1)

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
        <>
            <label className="relative flex items-center text-muted-foreground">
                <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 size-4" />
                <input
                    type="search"
                    value={filters.query}
                    onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })}
                    placeholder={t('Search board')}
                    aria-label={t('Search board')}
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
                            aria-label={person?.name ?? t('Unassigned')}
                            title={person?.name ?? t('Unassigned')}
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
                label={t('Filter')}
                trigger={
                    <>
                        <svg viewBox="0 0 16 16" className={icon} aria-hidden="true">
                            <path d="M2 4h12M4.5 8h7M7 12h2" />
                        </svg>
                        {t('Filter')}
                        {active > 0 && (
                            <span className="rounded-[9px] bg-primary px-1.5 text-xs/4.5 text-white">{active}</span>
                        )}
                    </>
                }
            >
                <label className="block px-2 py-1.5 text-[13px] font-medium text-muted-foreground">
                    {t('Type')}
                    <select
                        value={filters.type}
                        onChange={(event) =>
                            onFiltersChange({ ...filters, type: event.target.value as Filters['type'] })
                        }
                        className={selectClass}
                    >
                        <option value="">{t('All')}</option>
                        {issueTypes.map((type) => (
                            <option key={type.value} value={type.value}>
                                {t(type.name)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block px-2 py-1.5 text-[13px] font-medium text-muted-foreground">
                    {t('Priority')}
                    <select
                        value={filters.priority}
                        onChange={(event) =>
                            onFiltersChange({ ...filters, priority: event.target.value as Filters['priority'] })
                        }
                        className={selectClass}
                    >
                        <option value="">{t('All')}</option>
                        {priorityOptions.map((priority) => (
                            <option key={priority.value} value={priority.value}>
                                {t(priority.name)}
                            </option>
                        ))}
                    </select>
                </label>
                {epics.length > 0 && (
                    <label className="block px-2 py-1.5 text-[13px] font-medium text-muted-foreground">
                        {t('Epic')}
                        <select
                            value={filters.epic ?? ''}
                            onChange={(event) =>
                                onFiltersChange({
                                    ...filters,
                                    epic:
                                        event.target.value === ''
                                            ? null
                                            : event.target.value === 'none'
                                              ? 'none'
                                              : Number(event.target.value),
                                })
                            }
                            className={selectClass}
                            data-test="filter-epic"
                        >
                            <option value="">{t('All epics')}</option>
                            {epics.map((epic) => (
                                <option key={epic.id} value={epic.id}>
                                    {epic.name}
                                </option>
                            ))}
                            <option value="none">{t('No epic')}</option>
                        </select>
                    </label>
                )}
                <button
                    type="button"
                    className={menuItemClass}
                    onClick={() => onFiltersChange({ ...emptyFilters, lanes: filters.lanes })}
                >
                    {t('Clear filters')}
                </button>
            </Menu>
        </>
    )
}
