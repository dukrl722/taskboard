import { router } from '@inertiajs/react'
import { useEffect, useRef, useState } from 'react'

import EpicController from '@/actions/App/Http/Controllers/EpicController'
import IssueEpicController from '@/actions/App/Http/Controllers/IssueEpicController'
import ConfirmDialog from '@/components/access/confirm-dialog'
import { TypeIcon } from '@/components/board/icons'
import { buttonClass } from '@/components/board/menu'
import type { Can, Column, Epic, EpicColor, Issue } from '@/components/board/types'
import { EpicBar, epicProgress } from '@/components/epic/epic-panel'
import { epicColors, EpicSquare } from '@/components/epic/epic-tag'
import InputError from '@/components/input-error'
import NativeSelect from '@/components/native-select'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    projectId: number
    epic: Epic | null
    issues: Issue[]
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    can: Can
    onClose: () => void
    onCreated: (name: string) => void
    onOpenIssue: (key: string) => void
}

type Fields = { name: string; color: EpicColor; description: string; due_on: string }

const fieldClass =
    'mt-1 block h-10 w-full rounded-md border border-border bg-background px-2.5 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0 disabled:opacity-100'
const options = { preserveScroll: true, preserveState: true }

const fromEpic = (epic: Epic | null): Fields => ({
    name: epic?.name ?? '',
    color: epic?.color ?? 'purple',
    description: epic?.description ?? '',
    due_on: epic?.due_on ?? '',
})

export default function EpicDialog({
    projectId,
    epic,
    issues,
    columns,
    can,
    onClose,
    onCreated,
    onOpenIssue,
}: Readonly<Props>) {
    const { t, choice } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)
    const nameField = useRef<HTMLInputElement>(null)
    const [openedNew] = useState(epic === null)
    const [source, setSource] = useState(epic)
    const [fields, setFields] = useState<Fields>(fromEpic(epic))
    const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({})
    const [processing, setProcessing] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const editable = can.contribute

    if (epic !== source) {
        setSource(epic)
        setFields(fromEpic(epic))
    }

    useEffect(() => {
        dialog.current?.showModal()

        if (openedNew) {
            nameField.current?.focus()
        }
    }, [openedNew])

    const category = (issue: Issue) => columns.find((column) => column.id === issue.column_id)?.category ?? 'todo'
    const mine = epic ? issues.filter((issue) => issue.epic_id === epic.id) : []
    const loose = issues.filter((issue) => issue.epic_id === null)
    const progress = epic ? epicProgress(epic.id, issues, category) : null

    const save = (field: keyof Fields, value: string) => {
        setFields((current) => ({ ...current, [field]: value }))

        if (!epic || value === fromEpic(epic)[field]) {
            return
        }

        router.patch(
            EpicController.update({ project: projectId, epic: epic.id }).url,
            { [field]: value },
            {
                ...options,
                onSuccess: () => setErrors({}),
                onError: (messages) => {
                    setErrors(messages)
                    setFields((current) => ({ ...current, [field]: fromEpic(epic)[field] }))
                },
            },
        )
    }

    const create = (event: React.FormEvent) => {
        event.preventDefault()
        setProcessing(true)
        router.post(EpicController.store(projectId).url, fields, {
            ...options,
            onSuccess: () => onCreated(fields.name.trim()),
            onError: setErrors,
            onFinish: () => setProcessing(false),
        })
    }

    const assign = (id: number, target: number | null) => {
        router.put(IssueEpicController.update(projectId).url, { issues: [id], epic_id: target }, options)
    }

    const remove = () => {
        if (!epic) {
            return
        }

        setProcessing(true)
        router.delete(EpicController.destroy({ project: projectId, epic: epic.id }).url, {
            ...options,
            onSuccess: () => dialog.current?.close(),
            onFinish: () => setProcessing(false),
        })
    }

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-labelledby="epic-dialog-title"
            onClose={(event) => event.target === event.currentTarget && onClose()}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto max-h-[calc(100dvh-24px)] w-[min(680px,calc(100vw-24px))] overflow-auto rounded-[10px] border-0 bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="epic-dialog"
        >
            <form onSubmit={create} className="p-5">
                <fieldset disabled={!editable} className="contents">
                    <div className="mb-3 flex items-center gap-2">
                        <EpicSquare color={fields.color} className="size-4" />
                        <h2 id="epic-dialog-title" className="m-0 flex-1 truncate text-lg font-semibold">
                            {epic ? fields.name || epic.name : t('Create epic')}
                        </h2>
                        <button
                            type="button"
                            aria-label={t('Close')}
                            onClick={() => dialog.current?.close()}
                            className="size-9 rounded-md text-[22px] text-muted-foreground hover:bg-column"
                        >
                            ×
                        </button>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_170px] gap-3 max-[560px]:grid-cols-1">
                        <label className="block text-[13px] font-medium text-muted-foreground">
                            {t('Name')}
                            <input
                                ref={nameField}
                                required
                                maxLength={60}
                                value={fields.name}
                                onChange={(event) => setFields({ ...fields, name: event.target.value })}
                                onBlur={(event) => epic && save('name', event.target.value.trim())}
                                onKeyDown={(event) => epic && event.key === 'Enter' && event.currentTarget.blur()}
                                className={fieldClass}
                                data-test="epic-name"
                            />
                            <InputError message={errors.name} />
                        </label>
                        <label className="block text-[13px] font-medium text-muted-foreground">
                            {t('Due date')}
                            <input
                                type="date"
                                value={fields.due_on}
                                onChange={(event) =>
                                    epic
                                        ? save('due_on', event.target.value)
                                        : setFields({ ...fields, due_on: event.target.value })
                                }
                                className={fieldClass}
                            />
                            <InputError message={errors.due_on} />
                        </label>
                    </div>

                    <fieldset className="mt-3 text-[13px] font-medium text-muted-foreground">
                        <legend>{t('Color')}</legend>
                        <div className="mt-1 flex gap-2">
                            {epicColors.map((color) => (
                                <label
                                    key={color.value}
                                    title={t(color.name)}
                                    className="grid size-8 cursor-pointer place-items-center rounded-md border border-border has-checked:border-foreground has-checked:shadow-[0_0_0_1px_var(--foreground)] has-focus-visible:outline-2 has-focus-visible:outline-link"
                                    data-test={`epic-color-${color.value}`}
                                >
                                    <input
                                        type="radio"
                                        name="epic-color"
                                        value={color.value}
                                        checked={fields.color === color.value}
                                        onChange={() =>
                                            epic
                                                ? save('color', color.value)
                                                : setFields({ ...fields, color: color.value })
                                        }
                                        aria-label={t(color.name)}
                                        className="sr-only"
                                    />
                                    <EpicSquare color={color.value} className="size-4.5" />
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <label className="mt-3 block text-[13px] font-medium text-muted-foreground">
                        {t('Description')}
                        <textarea
                            rows={3}
                            maxLength={2000}
                            value={fields.description}
                            onChange={(event) => setFields({ ...fields, description: event.target.value })}
                            onBlur={(event) => epic && save('description', event.target.value.trim())}
                            placeholder={t('What this epic delivers')}
                            className={cn(fieldClass, 'h-auto py-2')}
                        />
                    </label>
                </fieldset>

                {epic && progress && (
                    <>
                        <h3 className="mt-5 mb-1.5 text-sm font-semibold">{t('Progress')}</h3>
                        <EpicBar progress={progress} className="h-2" />
                        <p className="mt-1.5 text-[13px] text-muted-foreground">
                            {t(':done/:total items done · :donePoints/:points points', {
                                done: progress.done,
                                total: progress.total,
                                donePoints: progress.donePoints,
                                points: progress.points,
                            })}
                        </p>

                        <h3 className="mt-5 mb-1.5 text-sm font-semibold">{t('Items in this epic')}</h3>
                        {mine.length === 0 ? (
                            <p className="text-[13px] text-muted-foreground">
                                {t(
                                    'No items yet. Add existing items below, or drag them onto the epic in the backlog.',
                                )}
                            </p>
                        ) : (
                            <ul className="m-0 list-none rounded-md border border-border p-0">
                                {mine.map((issue) => (
                                    <li
                                        key={issue.id}
                                        className="flex items-center gap-2 border-b border-border px-2.5 py-1.5 text-[13px] last:border-b-0"
                                        data-test={`epic-item-${issue.key}`}
                                    >
                                        <TypeIcon type={issue.type} className="size-3.5" />
                                        <span className="text-muted-foreground">{issue.key}</span>
                                        <button
                                            type="button"
                                            onClick={() => onOpenIssue(issue.key)}
                                            className="min-w-0 flex-1 truncate text-left hover:text-link hover:underline"
                                        >
                                            {issue.title}
                                        </button>
                                        <span
                                            className={cn(
                                                'rounded-[3px] px-1.5 text-[11px]/4.5 font-semibold uppercase',
                                                category(issue) === 'done' &&
                                                    'bg-[#3c8a7e]/15 text-[#2c6b61] dark:text-[#7cc8bb]',
                                                category(issue) === 'in_progress' && 'bg-link/15 text-link',
                                                category(issue) === 'todo' && 'bg-column text-muted-foreground',
                                            )}
                                        >
                                            {columns.find((column) => column.id === issue.column_id)?.name}
                                        </span>
                                        {editable && (
                                            <button
                                                type="button"
                                                onClick={() => assign(issue.id, null)}
                                                aria-label={t('Remove :key from this epic', { key: issue.key })}
                                                title={t('Remove from epic')}
                                                className="size-7 rounded-md text-lg/none text-muted-foreground hover:bg-column"
                                            >
                                                ×
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {editable && loose.length > 0 && (
                            <NativeSelect
                                value=""
                                aria-label={t('Add an existing item')}
                                onChange={(event) => {
                                    if (event.target.value) {
                                        assign(Number(event.target.value), epic.id)
                                    }
                                }}
                                compact
                                data-test="epic-add-item"
                            >
                                <option value="">{t('+ Add an existing item…')}</option>
                                {loose.map((issue) => (
                                    <option key={issue.id} value={issue.id}>
                                        {issue.key} {issue.title}
                                    </option>
                                ))}
                            </NativeSelect>
                        )}
                    </>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                    {epic ? (
                        <>
                            {can.manage && (
                                <button
                                    type="button"
                                    onClick={() => setDeleting(true)}
                                    className={cn(
                                        buttonClass,
                                        'border-destructive text-destructive hover:bg-destructive/10',
                                    )}
                                    data-test="epic-delete"
                                >
                                    {t('Delete epic')}
                                </button>
                            )}
                            <span className="flex-1" />
                            <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
                                {t('Close')}
                            </button>
                        </>
                    ) : (
                        <>
                            <span className="flex-1" />
                            <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
                                {t('Cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className={cn(
                                    buttonClass,
                                    'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                                )}
                                data-test="epic-save"
                            >
                                {t('Create epic')}
                            </button>
                        </>
                    )}
                </div>
            </form>

            {deleting && epic && (
                <ConfirmDialog
                    title={t('Delete :name?', { name: epic.name })}
                    message={
                        mine.length === 0
                            ? t('This epic has no items.')
                            : choice(
                                  ':count item will stay in the project, without an epic.',
                                  ':count items will stay in the project, without an epic.',
                                  mine.length,
                              )
                    }
                    confirmLabel={t('Delete epic')}
                    processing={processing}
                    onConfirm={remove}
                    onClose={() => setDeleting(false)}
                />
            )}
        </dialog>
    )
}
