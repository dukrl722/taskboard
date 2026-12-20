import { useEffect, useRef, useState } from 'react'

import { shortDate } from '@/components/board/dates'
import { buttonClass } from '@/components/board/menu'
import type { Can, Sprint } from '@/components/board/types'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    sprint: Sprint | null
    can: Can
    total: number
    sums: [number, number, number]
    selectedCount: number
    visibleCount: number
    collapsed: boolean
    dropping: boolean
    creating: boolean
    emptyText: string
    children: React.ReactNode
    onToggle: () => void
    onSelectAll: () => void
    onAction: () => void
    onCreatingChange: (creating: boolean) => void
    onCreate: (title: string) => void
    onDragOver: (event: React.DragEvent<HTMLElement>) => void
    onDrop: (event: React.DragEvent<HTMLElement>) => void
}

const actions = { active: 'Complete sprint', future: 'Start sprint', closed: '' }

export default function BacklogSection({
    sprint,
    can,
    total,
    sums,
    selectedCount,
    visibleCount,
    collapsed,
    dropping,
    creating,
    emptyText,
    children,
    onToggle,
    onSelectAll,
    onAction,
    onCreatingChange,
    onCreate,
    onDragOver,
    onDrop,
}: Readonly<Props>) {
    const trans = useTrans()
    const { t, choice } = trans
    const selectAll = useRef<HTMLInputElement>(null)
    const field = useRef<HTMLInputElement>(null)
    const [title, setTitle] = useState('')
    const name = sprint?.name ?? t('Backlog')
    const all = visibleCount > 0 && selectedCount === visibleCount

    useEffect(() => {
        if (selectAll.current) {
            selectAll.current.indeterminate = selectedCount > 0 && !all
        }
    }, [selectedCount, all])

    useEffect(() => {
        if (creating) {
            field.current?.focus()
        }
    }, [creating])

    return (
        <section
            onDragOver={onDragOver}
            onDrop={onDrop}
            className={cn(
                'mb-3.5 rounded-lg bg-column p-1.5',
                dropping && 'outline-2 outline-offset-2 outline-link outline-dashed',
            )}
            data-test={`section-${sprint?.id ?? 'backlog'}`}
        >
            <div className="flex flex-wrap items-center gap-2 py-2 pr-2.5 pl-3.25 font-semibold">
                {can.contribute && (
                    <input
                        ref={selectAll}
                        type="checkbox"
                        className="check"
                        checked={all}
                        disabled={visibleCount === 0}
                        onChange={onSelectAll}
                        aria-label={t('Select all items in :name', { name })}
                    />
                )}
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={!collapsed}
                    aria-label={t('Collapse or expand')}
                    className="ml-0.5 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-border"
                >
                    <svg
                        viewBox="0 0 16 16"
                        className={cn(
                            'size-4 fill-none stroke-current stroke-[1.5] transition-transform duration-150 [stroke-linecap:round] [stroke-linejoin:round]',
                            collapsed && '-rotate-90',
                        )}
                        aria-hidden="true"
                    >
                        <path d="M4 6l4 4 4-4" />
                    </svg>
                </button>
                <h2 className="m-0 text-[15px] font-semibold">{name}</h2>
                <span className="text-sm font-normal text-muted-foreground">
                    {sprint && `${shortDate(sprint.starts_on, trans)} – ${shortDate(sprint.ends_on, trans)} `}(
                    {choice(':count work item', ':count work items', total)})
                </span>
                {sprint?.status === 'active' && (
                    <span className="rounded px-2 py-px text-xs font-semibold [background:color-mix(in_srgb,var(--link)_20%,var(--card))]">
                        {t('Active')}
                    </span>
                )}
                <span className="flex-1" />
                <span className="flex gap-1" title={t('Points: to do, in progress, done')}>
                    {sums.map((sum, index) => (
                        <i
                            key={['todo', 'in_progress', 'done'][index]}
                            className={cn(
                                'min-w-6 rounded px-1.5 py-px text-center text-xs font-semibold not-italic',
                                ['bg-border', 'bg-[#3566c8] text-white', 'bg-[#3c8a7e] text-white'][index],
                            )}
                        >
                            {sum}
                        </i>
                    ))}
                </span>
                {can.manage && (
                    <button
                        type="button"
                        onClick={onAction}
                        className={cn(buttonClass, 'h-8 px-2.5 text-sm')}
                        data-test={`section-action-${sprint?.id ?? 'backlog'}`}
                    >
                        {sprint ? t(actions[sprint.status ?? 'future']) : t('Create sprint')}
                    </button>
                )}
            </div>

            {!collapsed && (
                <>
                    {sprint?.goal && (
                        <p className="-mt-1.5 mb-2 ml-3.25 text-[13px] text-muted-foreground">{sprint.goal}</p>
                    )}
                    <div className="overflow-hidden rounded-md border border-border">
                        {children ?? <div className="p-4 text-center text-sm text-muted-foreground">{emptyText}</div>}
                    </div>
                    {!can.contribute ? null : creating ? (
                        <input
                            ref={field}
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Escape') {
                                    setTitle('')
                                    onCreatingChange(false)
                                }

                                if (event.key === 'Enter') {
                                    if (title.trim() === '') {
                                        onCreatingChange(false)

                                        return
                                    }

                                    onCreate(title.trim())
                                    setTitle('')
                                }
                            }}
                            onBlur={() => title.trim() === '' && onCreatingChange(false)}
                            placeholder={t('What needs to be done? Press Enter to create')}
                            aria-label={t('New item title')}
                            className="mt-2 h-10 w-full rounded-md border border-link bg-card px-3 text-base text-foreground outline-0"
                            data-test={`create-title-${sprint?.id ?? 'backlog'}`}
                        />
                    ) : (
                        <button
                            type="button"
                            onClick={() => onCreatingChange(true)}
                            className="mt-2 flex min-h-10 w-full items-center rounded-md border border-dashed border-border px-3 text-[15px] text-muted-foreground hover:bg-card hover:text-foreground"
                            data-test={`create-${sprint?.id ?? 'backlog'}`}
                        >
                            {t('+ Create')}
                        </button>
                    )}
                </>
            )}
        </section>
    )
}
