import { router, useForm } from '@inertiajs/react'
import { useEffect, useRef, useState } from 'react'

import ColumnController from '@/actions/App/Http/Controllers/ColumnController'
import { buttonClass } from '@/components/board/menu'
import type { Column } from '@/components/board/types'
import InputError from '@/components/input-error'
import NativeSelect from '@/components/native-select'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    projectId: number
    column: Column | null
    categories: { value: Column['category']; label: string }[]
    onClose: () => void
}

const fieldClass =
    'mt-1 block h-10 w-full rounded-md border border-border bg-background px-2.5 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0'

export default function ColumnDialog({ projectId, column, categories, onClose }: Readonly<Props>) {
    const { t } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)
    const form = useForm({
        name: column?.name ?? '',
        wip_limit: column?.wip_limit ? String(column.wip_limit) : '',
        category: column?.category ?? 'in_progress',
    })
    const [deleteError, setDeleteError] = useState<string>()

    useEffect(() => {
        dialog.current?.showModal()
    }, [])

    const submit = (event: React.FormEvent) => {
        event.preventDefault()

        const options = { preserveScroll: true, onSuccess: onClose }

        if (column) {
            form.submit(ColumnController.update({ project: projectId, column: column.id }), options)
        } else {
            form.submit(ColumnController.store(projectId), options)
        }
    }

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            onClose={onClose}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto w-[min(640px,calc(100vw-24px))] rounded-[10px] border-0 bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="column-dialog"
        >
            <form onSubmit={submit} className="p-5">
                <div className="mb-2 flex items-center gap-2 text-[13px] text-muted-foreground">
                    <span>{column ? t('Edit column') : t('New column')}</span>
                    <button
                        type="button"
                        aria-label={t('Close')}
                        onClick={() => dialog.current?.close()}
                        className="ml-auto size-9 rounded-md text-[22px] text-muted-foreground hover:bg-column"
                    >
                        ×
                    </button>
                </div>
                <div className="my-3.5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <label className="block text-[13px] font-medium text-muted-foreground">
                        {t('Name')}
                        {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
                        <input
                            autoFocus
                            required
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            className={fieldClass}
                            data-test="column-name"
                        />
                        <InputError message={form.errors.name} />
                    </label>
                    <label className="block text-[13px] font-medium text-muted-foreground">
                        {t('WIP limit (0 = none)')}
                        <input
                            type="number"
                            min={0}
                            max={99}
                            inputMode="numeric"
                            value={form.data.wip_limit}
                            onChange={(event) => form.setData('wip_limit', event.target.value)}
                            className={fieldClass}
                        />
                        <InputError message={form.errors.wip_limit} />
                    </label>
                    <label className="block text-[13px] font-medium text-muted-foreground">
                        {t('Category')}
                        <NativeSelect
                            value={form.data.category}
                            onChange={(event) => form.setData('category', event.target.value as Column['category'])}
                            className="mt-1"
                        >
                            {categories.map((category) => (
                                <option key={category.value} value={category.value}>
                                    {category.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </label>
                </div>
                <InputError message={deleteError} />
                <div className="mt-4 flex flex-wrap gap-2">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                        )}
                        data-test="column-save"
                    >
                        {t('Save')}
                    </button>
                    <span className="flex-1" />
                    {column && (
                        <button
                            type="button"
                            onClick={() =>
                                router.delete(ColumnController.destroy({ project: projectId, column: column.id }).url, {
                                    preserveScroll: true,
                                    preserveState: true,
                                    onSuccess: onClose,
                                    onError: (errors) => setDeleteError(errors.column),
                                })
                            }
                            className={cn(buttonClass, 'border-destructive text-destructive hover:bg-destructive/10')}
                        >
                            {t('Delete column')}
                        </button>
                    )}
                </div>
            </form>
        </dialog>
    )
}
