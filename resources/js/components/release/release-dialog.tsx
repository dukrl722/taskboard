import { useForm } from '@inertiajs/react'
import { useEffect, useRef } from 'react'

import ReleaseController from '@/actions/App/Http/Controllers/ReleaseController'
import { buttonClass } from '@/components/board/menu'
import InputError from '@/components/input-error'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    projectId: number
    onClose: () => void
}

const fieldClass =
    'mt-1 block h-10 w-full rounded-md border border-border bg-background px-2.5 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0'

export default function ReleaseDialog({ projectId, onClose }: Readonly<Props>) {
    const { t } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)
    const name = useRef<HTMLInputElement>(null)
    const form = useForm({ name: '', due_on: '', description: '' })

    useEffect(() => {
        dialog.current?.showModal()
        name.current?.focus()
    }, [])

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        form.submit(ReleaseController.store(projectId), {
            preserveScroll: true,
            onSuccess: () => dialog.current?.close(),
        })
    }

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-label={t('New release')}
            onClose={onClose}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto w-[min(640px,calc(100vw-24px))] rounded-[10px] border-0 bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="release-dialog"
        >
            <form onSubmit={submit} className="p-5">
                <div className="mb-2 flex items-center gap-2 text-[13px] text-muted-foreground">
                    <span>{t('New release')}</span>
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
                        {t('Version')}
                        <input
                            ref={name}
                            required
                            maxLength={40}
                            placeholder="v1.6.0"
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            className={fieldClass}
                            data-test="release-name"
                        />
                        <InputError message={form.errors.name} />
                    </label>
                    <label className="block text-[13px] font-medium text-muted-foreground">
                        {t('Due date')}
                        <input
                            type="date"
                            value={form.data.due_on}
                            onChange={(event) => form.setData('due_on', event.target.value)}
                            className={fieldClass}
                        />
                        <InputError message={form.errors.due_on} />
                    </label>
                </div>
                <label className="block text-[13px] font-medium text-muted-foreground">
                    {t('Description')}
                    <input
                        maxLength={255}
                        value={form.data.description}
                        onChange={(event) => form.setData('description', event.target.value)}
                        className={fieldClass}
                    />
                    <InputError message={form.errors.description} />
                </label>
                <div className="mt-4 flex flex-wrap gap-2">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                        )}
                        data-test="release-save"
                    >
                        {t('Create release')}
                    </button>
                </div>
            </form>
        </dialog>
    )
}
