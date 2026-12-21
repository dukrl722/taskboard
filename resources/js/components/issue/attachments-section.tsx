import { router } from '@inertiajs/react'
import { ChevronLeft, ChevronRight, Download, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'

import AttachmentController from '@/actions/App/Http/Controllers/AttachmentController'
import { ago } from '@/components/board/dates'
import type { Attachment } from '@/components/board/types'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const maxSize = 10 * 1024 * 1024
const maxFiles = 10

const extensionColors: Record<string, string> = {
    PDF: 'bg-[#c4453c]',
    DOC: 'bg-[#2f5db8]',
    DOCX: 'bg-[#2f5db8]',
    XLS: 'bg-[#2f7d46]',
    XLSX: 'bg-[#2f7d46]',
    CSV: 'bg-[#2f7d46]',
    ZIP: 'bg-[#8a6d1f]',
    JSON: 'bg-[#7a46c2]',
    MP4: 'bg-[#b7791f]',
    MOV: 'bg-[#b7791f]',
}

const extension = (name: string) => (/\.([a-z0-9]{1,5})$/i.exec(name)?.[1] ?? 'file').toUpperCase()

const kind = (attachment: Attachment) =>
    /^image\/(png|jpe?g|gif|webp|svg\+xml|avif|bmp)$/.test(attachment.mime_type)
        ? 'image'
        : /^text\/|\/json$/.test(attachment.mime_type)
          ? 'text'
          : 'file'

const hasFiles = (event: DragEvent) => [...(event.dataTransfer?.types ?? [])].includes('Files')

function Badge({ name, large = false }: Readonly<{ name: string; large?: boolean }>) {
    const ext = extension(name)

    return (
        <span
            className={cn(
                'rounded-[5px] px-2.25 py-1.5 text-xs/none font-bold tracking-wide text-white',
                large && 'rounded-[10px] px-4.5 py-3.5 text-lg/none',
                extensionColors[ext] ?? 'bg-[#5b6477]',
            )}
        >
            {ext}
        </span>
    )
}

export function useFileSize() {
    const { intl } = useTrans()

    return (bytes: number) => {
        const format = (value: number) => value.toLocaleString(intl, { maximumFractionDigits: 1 })

        if (bytes < 1024) {
            return `${bytes} B`
        }

        return bytes < 1024 * 1024 ? `${format(bytes / 1024)} KB` : `${format(bytes / 1024 / 1024)} MB`
    }
}

export function useAttachmentUpload({
    target,
    issueKey,
    canEdit,
    dialog,
}: Readonly<{
    target: { project: number; issue: number } | null
    issueKey: string
    canEdit: boolean
    dialog: React.RefObject<HTMLDialogElement | null>
}>) {
    const { t, choice } = useTrans()
    const [progress, setProgress] = useState<number | null>(null)
    const [dropping, setDropping] = useState(false)

    const upload = (files: File[]) => {
        if (!target || !canEdit || files.length === 0) {
            return
        }

        const tooBig = files.filter((file) => file.size > maxSize)
        const accepted = files.filter((file) => file.size <= maxSize).slice(0, maxFiles)

        if (tooBig.length > 0) {
            toast.error(
                tooBig.length === 1
                    ? t(':name is larger than 10 MB', { name: tooBig[0].name })
                    : choice(':count file is larger than 10 MB', ':count files are larger than 10 MB', tooBig.length),
            )
        }

        if (files.length - tooBig.length > maxFiles) {
            toast.error(t('You can attach up to :count files at a time', { count: maxFiles }))
        }

        if (accepted.length === 0) {
            return
        }

        router.post(
            AttachmentController.store(target).url,
            { files: accepted },
            {
                forceFormData: true,
                preserveScroll: true,
                preserveState: true,
                preserveUrl: true,
                async: true,
                onProgress: (event) => setProgress(event?.percentage ?? null),
                onSuccess: () =>
                    toast.success(
                        accepted.length === 1
                            ? t(':name attached', { name: accepted[0].name })
                            : choice(':count file attached', ':count files attached', accepted.length),
                    ),
                onError: (errors) => {
                    const message = Object.values(errors)[0]

                    if (message) {
                        toast.error(message)
                    }
                },
                onFinish: () => setProgress(null),
            },
        )
    }

    const uploadRef = useRef(upload)
    const enabled = canEdit && target !== null

    useEffect(() => {
        uploadRef.current = upload
    })

    useEffect(() => {
        const element = dialog.current

        if (!element || !enabled) {
            return
        }

        let depth = 0

        const enter = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return
            }

            event.preventDefault()
            depth++
            setDropping(true)
        }

        const over = (event: DragEvent) => {
            if (hasFiles(event)) {
                event.preventDefault()

                if (event.dataTransfer) {
                    event.dataTransfer.dropEffect = 'copy'
                }
            }
        }

        const leave = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return
            }

            depth = Math.max(0, depth - 1)

            if (depth === 0) {
                setDropping(false)
            }
        }

        const drop = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return
            }

            event.preventDefault()
            depth = 0
            setDropping(false)
            uploadRef.current([...(event.dataTransfer?.files ?? [])])
        }

        const paste = (event: ClipboardEvent) => {
            const files = [...(event.clipboardData?.files ?? [])]
            const field = event.target instanceof Element && event.target.closest('textarea, input')

            if (files.length === 0 || (field && event.clipboardData?.getData('text'))) {
                return
            }

            event.preventDefault()
            uploadRef.current(files)
        }

        element.addEventListener('dragenter', enter)
        element.addEventListener('dragover', over)
        element.addEventListener('dragleave', leave)
        element.addEventListener('drop', drop)
        element.addEventListener('paste', paste)

        return () => {
            element.removeEventListener('dragenter', enter)
            element.removeEventListener('dragover', over)
            element.removeEventListener('dragleave', leave)
            element.removeEventListener('drop', drop)
            element.removeEventListener('paste', paste)
        }
    }, [dialog, enabled])

    const overlay =
        dropping && dialog.current
            ? createPortal(
                  <div className="pointer-events-none absolute inset-2 z-10 grid place-items-center rounded-[10px] border-2 border-dashed border-link bg-background/85 text-[17px] font-semibold text-link">
                      {t('Drop files to attach them to :key', { key: issueKey })}
                  </div>,
                  dialog.current,
              )
            : null

    return { upload, progress, overlay }
}

export default function AttachmentsSection({
    target,
    attachments,
    canEdit,
    upload,
    progress,
    picker,
}: Readonly<{
    target: { project: number; issue: number }
    attachments: Attachment[]
    canEdit: boolean
    upload: (files: File[]) => void
    progress: number | null
    picker: React.RefObject<HTMLInputElement | null>
}>) {
    const trans = useTrans()
    const { t } = trans
    const size = useFileSize()
    const [confirming, setConfirming] = useState<number | null>(null)
    const [previewing, setPreviewing] = useState<number | null>(null)

    const remove = (attachment: Attachment) =>
        router.delete(AttachmentController.destroy({ ...target, attachment: attachment.id }).url, {
            preserveScroll: true,
            preserveState: true,
            preserveUrl: true,
            async: true,
            onSuccess: () => toast.success(t(':name deleted', { name: attachment.name })),
            onFinish: () => setConfirming(null),
        })

    return (
        <>
            <input
                ref={picker}
                type="file"
                multiple
                hidden
                onChange={(event) => {
                    upload([...(event.target.files ?? [])])
                    event.target.value = ''
                }}
                data-test="attachment-input"
            />
            {attachments.length > 0 && (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5" data-test="attachments">
                    {attachments.map((attachment, index) => (
                        <li
                            key={attachment.id}
                            className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card focus-within:border-link hover:border-link"
                            data-test={`attachment-${attachment.name}`}
                        >
                            <button
                                type="button"
                                onClick={() => setPreviewing(index)}
                                aria-label={t('Preview :name', { name: attachment.name })}
                                className="grid h-24 w-full place-items-center overflow-hidden bg-column focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-link"
                            >
                                {kind(attachment) === 'image' ? (
                                    <img
                                        src={attachment.url}
                                        alt=""
                                        className="size-full object-cover"
                                        loading="lazy"
                                    />
                                ) : (
                                    <Badge name={attachment.name} />
                                )}
                            </button>
                            <div className="min-w-0 px-2.25 pt-1.75 pb-2 text-[13px]/tight">
                                <b className="block truncate font-medium" title={attachment.name}>
                                    {attachment.name}
                                </b>
                                <small className="text-xs text-muted-foreground">
                                    {size(attachment.size)}
                                    {attachment.created_at && ` · ${ago(attachment.created_at, trans)}`}
                                </small>
                            </div>
                            {confirming === attachment.id ? (
                                <div className="absolute inset-x-0 top-0 flex h-24 flex-col items-center justify-center gap-2 bg-card/95 px-2 text-center text-[13px]">
                                    <span>{t('Delete this file?')}</span>
                                    <span className="flex gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setConfirming(null)}
                                            className="h-7 rounded-md border border-border px-2.5 hover:bg-column"
                                        >
                                            {t('Cancel')}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => remove(attachment)}
                                            className="h-7 rounded-md bg-destructive px-2.5 font-medium text-white hover:brightness-110"
                                            data-test="attachment-confirm-delete"
                                        >
                                            {t('Delete')}
                                        </button>
                                    </span>
                                </div>
                            ) : (
                                <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                                    <a
                                        href={attachment.url}
                                        download={attachment.name}
                                        aria-label={t('Download :name', { name: attachment.name })}
                                        title={t('Download')}
                                        className="grid size-7 place-items-center rounded-md bg-card text-foreground shadow-[0_1px_4px_rgb(0_0_0/0.3)] hover:text-link"
                                    >
                                        <Download className="size-3.75" />
                                    </a>
                                    {canEdit && (
                                        <button
                                            type="button"
                                            onClick={() => setConfirming(attachment.id)}
                                            aria-label={t('Delete :name', { name: attachment.name })}
                                            title={t('Delete')}
                                            className="grid size-7 place-items-center rounded-md bg-card text-foreground shadow-[0_1px_4px_rgb(0_0_0/0.3)] hover:text-destructive"
                                            data-test="attachment-delete"
                                        >
                                            <Trash2 className="size-3.75" />
                                        </button>
                                    )}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {progress !== null && (
                <output className="mt-2.5 block">
                    <span className="block h-1.5 overflow-hidden rounded-full bg-border">
                        <i className="block h-full bg-link transition-[width]" style={{ width: `${progress}%` }} />
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {t('Uploading… :percent%', { percent: progress })}
                    </span>
                </output>
            )}
            {canEdit ? (
                <div className="mt-2.5 rounded-lg border-[1.5px] border-dashed border-border px-3 py-3.5 text-center text-sm text-muted-foreground">
                    {t('Drop files here, paste an image, or')}{' '}
                    <button type="button" onClick={() => picker.current?.click()} className="text-link underline">
                        {t('browse')}
                    </button>
                    <small className="mt-0.5 block text-xs">{t('Up to 10 MB each')}</small>
                </div>
            ) : (
                attachments.length === 0 && <p className="text-sm text-muted-foreground">{t('No attachments')}</p>
            )}
            {previewing !== null && attachments[previewing] && (
                <Preview
                    attachments={attachments}
                    index={previewing}
                    onIndexChange={setPreviewing}
                    onClose={() => setPreviewing(null)}
                    size={size}
                />
            )}
        </>
    )
}

export function Preview({
    attachments,
    index,
    onIndexChange,
    onClose,
    size,
}: Readonly<{
    attachments: Attachment[]
    index: number
    onIndexChange: (index: number) => void
    onClose: () => void
    size: (bytes: number) => string
}>) {
    const trans = useTrans()
    const { t } = trans
    const dialog = useRef<HTMLDialogElement>(null)
    const attachment = attachments[index]
    const [text, setText] = useState<{ id: number; body: string | null } | null>(null)
    const step = (delta: number) => onIndexChange((index + delta + attachments.length) % attachments.length)

    useEffect(() => {
        dialog.current?.showModal()
    }, [])

    useEffect(() => {
        if (kind(attachment) !== 'text' || text?.id === attachment.id) {
            return
        }

        const controller = new AbortController()

        fetch(attachment.url, { signal: controller.signal })
            .then((response) => (response.ok ? response.text() : null))
            .then((body) => setText({ id: attachment.id, body: body === null ? null : body.slice(0, 200_000) }))
            .catch(() => undefined)

        return () => controller.abort()
    }, [attachment, text])

    return (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-label={t('Attachment preview')}
            onClose={onClose}
            onKeyDown={(event) => {
                if (attachments.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
                    step(event.key === 'ArrowLeft' ? -1 : 1)
                }
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    dialog.current?.close()
                }
            }}
            className="m-auto h-[min(820px,calc(100dvh-24px))] max-h-none w-[min(1100px,calc(100vw-24px))] max-w-none flex-col overflow-hidden rounded-[10px] border border-[#2a3348] bg-[#0b0f19] p-0 text-[#e6e9f0] backdrop:bg-[rgb(4_6_14/0.78)] open:flex"
            data-test="attachment-preview"
        >
            <div className="flex items-center gap-2.5 border-b border-[#222a3b] py-2.5 pr-3 pl-4.5">
                <div className="grid min-w-0">
                    <b className="truncate text-[15px] font-semibold">{attachment.name}</b>
                    <small className="text-xs text-[#97a1b6]">
                        {[
                            size(attachment.size),
                            attachment.author?.name,
                            attachment.created_at ? ago(attachment.created_at, trans) : null,
                            `${index + 1}/${attachments.length}`,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </small>
                </div>
                <span className="flex-1" />
                <a
                    href={attachment.url}
                    download={attachment.name}
                    aria-label={t('Download')}
                    title={t('Download')}
                    className="grid size-8.5 place-items-center rounded-md border border-[#2f3a52] hover:bg-[#1a2132]"
                >
                    <Download className="size-4" />
                </a>
                <button
                    type="button"
                    onClick={() => dialog.current?.close()}
                    aria-label={t('Close')}
                    title={t('Close')}
                    className="grid size-8.5 place-items-center rounded-md border border-[#2f3a52] hover:bg-[#1a2132]"
                >
                    <X className="size-4" />
                </button>
            </div>
            <div className="grid min-h-0 flex-1 place-items-center px-16 py-4.5">
                {kind(attachment) === 'image' && (
                    <img
                        key={attachment.id}
                        src={attachment.url}
                        alt={attachment.name}
                        className="max-h-full max-w-full rounded bg-white object-contain"
                    />
                )}
                {kind(attachment) === 'text' &&
                    (text?.id === attachment.id ? (
                        text.body === null ? (
                            <p className="text-[#97a1b6]">{t('This file is no longer available')}</p>
                        ) : (
                            <pre className="m-0 size-full overflow-auto rounded-lg bg-[#121826] px-4.5 py-4 font-mono text-[13px]/relaxed whitespace-pre-wrap">
                                {text.body}
                            </pre>
                        )
                    ) : (
                        <p className="text-[#97a1b6]">{t('Loading…')}</p>
                    ))}
                {kind(attachment) === 'file' && (
                    <div className="grid justify-items-center gap-3 text-center text-[#97a1b6]">
                        <Badge name={attachment.name} large />
                        <p className="m-0">{t('No preview for this file type')}</p>
                        <a
                            href={attachment.url}
                            download={attachment.name}
                            className="inline-flex h-9.5 items-center gap-1.75 rounded-md bg-primary px-3 font-medium text-primary-foreground hover:brightness-110"
                        >
                            <Download className="size-4" />
                            {t('Download')}
                        </a>
                    </div>
                )}
            </div>
            {attachments.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => step(-1)}
                        aria-label={t('Previous attachment')}
                        className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-[#2f3a52] bg-[rgb(15_20_32/0.85)] hover:bg-[#1f2738]"
                    >
                        <ChevronLeft className="size-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => step(1)}
                        aria-label={t('Next attachment')}
                        className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-[#2f3a52] bg-[rgb(15_20_32/0.85)] hover:bg-[#1f2738]"
                    >
                        <ChevronRight className="size-5" />
                    </button>
                </>
            )}
        </dialog>
    )
}
