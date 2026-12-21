import { router } from '@inertiajs/react'
import { Check, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import ReleaseIssueController from '@/actions/App/Http/Controllers/ReleaseIssueController'
import { TypeIcon } from '@/components/board/icons'
import { buttonClass } from '@/components/board/menu'
import type { Column, Issue } from '@/components/board/types'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type Candidate = Pick<Issue, 'id' | 'key' | 'title' | 'type' | 'column_id'>

type Props = {
    projectId: number
    release: { id: number; name: string }
    candidates: Candidate[]
    columns: Pick<Column, 'id' | 'name'>[]
    onClose: () => void
}

export default function AddItemsDialog({ projectId, release, candidates, columns, onClose }: Readonly<Props>) {
    const { t, choice } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)
    const input = useRef<HTMLInputElement>(null)
    const [search, setSearch] = useState('')
    const [selected, setSelected] = useState<Set<number>>(new Set())
    const [processing, setProcessing] = useState(false)
    const [errors, setErrors] = useState<string | null>(null)
    const term = useDebouncedValue(search).trim().toLowerCase()
    const matches =
        term === '' ? [] : candidates.filter((issue) => `${issue.key} ${issue.title}`.toLowerCase().includes(term))

    useEffect(() => {
        dialog.current?.showModal()
        input.current?.focus()
    }, [])

    const toggle = (id: number) => {
        const next = new Set(selected)

        if (next.has(id)) {
            next.delete(id)
        } else {
            next.add(id)
        }

        setSelected(next)
    }

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        router.post(
            ReleaseIssueController.store({ project: projectId, release: release.id }).url,
            { issues: [...selected] },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onSuccess: () => dialog.current?.close(),
                onError: (failures) => setErrors(Object.values(failures)[0] ?? null),
                onFinish: () => setProcessing(false),
            },
        )
    }

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-labelledby="add-items-title"
            onClose={onClose}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto w-[min(640px,calc(100vw-24px))] rounded-[10px] border-0 bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="add-items-dialog"
        >
            <form onSubmit={submit} className="flex max-h-[min(640px,calc(100vh-48px))] flex-col p-5">
                <div className="mb-3 flex items-center gap-2">
                    <h2 id="add-items-title" className="text-lg font-semibold">
                        {t('Add items to :name', { name: release.name })}
                    </h2>
                    <button
                        type="button"
                        aria-label={t('Close')}
                        onClick={() => dialog.current?.close()}
                        className="ml-auto size-9 rounded-md text-[22px] text-muted-foreground hover:bg-column"
                    >
                        ×
                    </button>
                </div>
                <label className="relative block">
                    <span className="sr-only">{t('Search items to add')}</span>
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                        ref={input}
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={t('Search by key or title…')}
                        className="h-9.5 w-full rounded-md border border-border bg-background pr-2.5 pl-8.5 text-sm text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0"
                        data-test="release-search"
                    />
                </label>
                <ul className="-mx-1 mt-2 grid min-h-0 flex-1 content-start gap-0.5 overflow-auto px-1 py-0.5">
                    {matches.length === 0 && (
                        <li className="px-2 py-3 text-center text-sm text-muted-foreground">
                            {candidates.length === 0
                                ? t('Every item in this project is already in this release.')
                                : term === ''
                                  ? t('Type a key or title to find items.')
                                  : t('No items match your search')}
                        </li>
                    )}
                    {matches.map((issue) => {
                        const checked = selected.has(issue.id)

                        return (
                            <li key={issue.id}>
                                <label
                                    className={cn(
                                        'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md bg-card px-2 py-1.5 text-sm hover:shadow-[0_0_0_1px_var(--link)] has-focus-visible:shadow-[0_0_0_2px_var(--link)]',
                                        checked && 'shadow-[0_0_0_1px_var(--link)]',
                                    )}
                                    data-test={`add-${issue.key}`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggle(issue.id)}
                                        className="peer sr-only"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="grid size-4 shrink-0 place-items-center rounded border border-border bg-background text-white peer-checked:border-primary peer-checked:bg-primary"
                                    >
                                        {checked && <Check className="size-3" strokeWidth={3} />}
                                    </span>
                                    <TypeIcon type={issue.type} />
                                    <span className="w-15 shrink-0 text-[13px] text-muted-foreground">{issue.key}</span>
                                    <span className="min-w-0 flex-1 truncate">{issue.title}</span>
                                    <span className="text-[13px] whitespace-nowrap text-muted-foreground">
                                        {columns.find((column) => column.id === issue.column_id)?.name}
                                    </span>
                                </label>
                            </li>
                        )
                    })}
                </ul>
                {errors && <p className="mt-2 text-sm text-destructive">{errors}</p>}
                <div className="mt-4 flex items-center justify-end gap-2">
                    <span className="mr-auto text-sm text-muted-foreground" aria-live="polite">
                        {selected.size > 0 && choice(':count item selected', ':count items selected', selected.size)}
                    </span>
                    <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
                        {t('Cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={selected.size === 0 || processing}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110 disabled:opacity-50',
                        )}
                        data-test="add-items-submit"
                    >
                        {selected.size > 0
                            ? choice('Add :count item', 'Add :count items', selected.size)
                            : t('Add items')}
                    </button>
                </div>
            </form>
        </dialog>
    )
}
