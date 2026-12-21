import { useForm } from '@inertiajs/react'
import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import ProjectMemberController from '@/actions/App/Http/Controllers/ProjectMemberController'
import type { RoleOption } from '@/components/access/role-cards'
import RoleCards from '@/components/access/role-cards'
import { buttonClass } from '@/components/board/menu'
import UserAvatar from '@/components/user-avatar'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type Candidate = {
    id: number
    name: string
    email: string
    job_title: string | null
    avatar_url: string | null
}

type Props = {
    projectId: number
    projectName: string
    candidates: Candidate[]
    roles: RoleOption[]
    onClose: () => void
}

export default function AddPeopleDialog({ projectId, projectName, candidates, roles, onClose }: Readonly<Props>) {
    const { t } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)
    const [query, setQuery] = useState('')
    const form = useForm<{ user_ids: number[]; role: string }>({ user_ids: [], role: 'member' })
    const term = useDebouncedValue(query).trim().toLowerCase()
    const visible = candidates.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(term))
    const allChosen = visible.length > 0 && visible.every((person) => form.data.user_ids.includes(person.id))
    const count = form.data.user_ids.length

    useEffect(() => {
        dialog.current?.showModal()
    }, [])

    const toggle = (id: number) =>
        form.setData(
            'user_ids',
            form.data.user_ids.includes(id)
                ? form.data.user_ids.filter((chosen) => chosen !== id)
                : [...form.data.user_ids, id],
        )

    const toggleAll = () => {
        const ids = visible.map((person) => person.id)

        form.setData(
            'user_ids',
            allChosen
                ? form.data.user_ids.filter((id) => !ids.includes(id))
                : [...new Set([...form.data.user_ids, ...ids])],
        )
    }

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        form.submit(ProjectMemberController.store(projectId), {
            preserveScroll: true,
            onSuccess: () => dialog.current?.close(),
        })
    }

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-labelledby="add-people-title"
            onClose={onClose}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto max-h-[calc(100svh-24px)] w-[min(620px,calc(100vw-24px))] rounded-[10px] border-0 bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="add-people-dialog"
        >
            <form onSubmit={submit} className="p-5">
                <div className="mb-1 flex items-center gap-2">
                    <h2 id="add-people-title" className="text-lg font-semibold">
                        {t('Add people to :project', { project: projectName })}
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

                {candidates.length === 0 ? (
                    <p className="my-6 text-center text-muted-foreground">
                        {t('Everyone already has a role in this project. Create new accounts in Administration.')}
                    </p>
                ) : (
                    <>
                        <div className="my-3 flex flex-wrap items-center gap-3">
                            <label className="relative flex flex-1 items-center text-muted-foreground">
                                <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 size-4" />
                                <input
                                    type="search"
                                    autoFocus
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder={t('Search people')}
                                    aria-label={t('Search people')}
                                    className="h-9.5 w-full rounded-md border border-border bg-background pr-2.5 pl-8 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0"
                                />
                            </label>
                            <span className="text-sm text-muted-foreground" aria-live="polite">
                                {t(':count selected', { count })}
                            </span>
                            <button
                                type="button"
                                onClick={toggleAll}
                                disabled={visible.length === 0}
                                className={cn(buttonClass, 'h-8 text-sm')}
                            >
                                {allChosen ? t('Clear') : t('Select all')}
                            </button>
                        </div>

                        <div className="max-h-60 overflow-auto rounded-md border border-border">
                            {visible.map((person) => (
                                <label
                                    key={person.id}
                                    className="flex cursor-pointer items-center gap-2.5 border-b border-border px-3 py-2 last:border-b-0 hover:bg-column has-checked:bg-link/8"
                                    data-test={`candidate-${person.id}`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={form.data.user_ids.includes(person.id)}
                                        onChange={() => toggle(person.id)}
                                        className="size-4 accent-primary"
                                    />
                                    <UserAvatar user={person} />
                                    <span className="min-w-0 text-sm">
                                        <b className="block truncate">{person.name}</b>
                                        <small className="block truncate text-xs text-muted-foreground">
                                            {[person.email, person.job_title].filter(Boolean).join(' · ')}
                                        </small>
                                    </span>
                                </label>
                            ))}
                            {visible.length === 0 && (
                                <p className="p-5 text-center text-sm text-muted-foreground">
                                    {t('No people match your search')}
                                </p>
                            )}
                        </div>

                        <p className="mt-4 mb-2 text-[13px] font-medium text-muted-foreground">{t('Role')}</p>
                        <RoleCards
                            name="add-role"
                            label={t('Role')}
                            kind="project"
                            options={roles}
                            value={form.data.role}
                            onChange={(role) => form.setData('role', role)}
                        />
                    </>
                )}

                <div className="mt-5 flex justify-end gap-2">
                    <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
                        {t('Cancel')}
                    </button>
                    {candidates.length > 0 && (
                        <button
                            type="submit"
                            disabled={count === 0 || form.processing}
                            className={cn(
                                buttonClass,
                                'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                            )}
                            data-test="add-people-submit"
                        >
                            {count > 1 ? t('Add :count people', { count }) : t('Add')}
                        </button>
                    )}
                </div>
            </form>
        </dialog>
    )
}
