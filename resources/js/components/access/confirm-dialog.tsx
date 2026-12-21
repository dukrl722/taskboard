import { useEffect, useRef } from 'react'

import { buttonClass } from '@/components/board/menu'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
    title: string
    message: string
    confirmLabel: string
    processing?: boolean
    tone?: 'destructive' | 'primary'
    onConfirm: () => void
    onClose: () => void
}

export default function ConfirmDialog({
    title,
    message,
    confirmLabel,
    processing = false,
    tone = 'destructive',
    onConfirm,
    onClose,
}: Readonly<Props>) {
    const { t } = useTrans()
    const dialog = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        dialog.current?.showModal()
    }, [])

    return (
        <dialog
            ref={dialog}
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onClose={onClose}
            className="m-auto w-[min(440px,calc(100vw-24px))] rounded-[10px] border-0 bg-background p-5 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)]"
            data-test="confirm-dialog"
        >
            <h2 id="confirm-title" className="mb-2 text-lg font-semibold">
                {title}
            </h2>
            <p id="confirm-message" className="text-sm text-muted-foreground">
                {message}
            </p>
            <div className="mt-5 flex justify-end gap-2">
                <button type="button" autoFocus onClick={() => dialog.current?.close()} className={buttonClass}>
                    {t('Cancel')}
                </button>
                <button
                    type="button"
                    disabled={processing}
                    onClick={onConfirm}
                    className={cn(
                        buttonClass,
                        'text-white hover:brightness-110',
                        tone === 'destructive'
                            ? 'border-destructive bg-destructive hover:bg-destructive'
                            : 'border-primary bg-primary hover:bg-primary',
                    )}
                    data-test="confirm-button"
                >
                    {confirmLabel}
                </button>
            </div>
        </dialog>
    )
}
