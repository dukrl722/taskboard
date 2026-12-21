import { router } from '@inertiajs/react'
import { ImagePlus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import DescriptionImageController from '@/actions/App/Http/Controllers/DescriptionImageController'
import type { Attachment } from '@/components/board/types'
import { Preview, useFileSize } from '@/components/issue/attachments-section'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type PendingImage = { key: number; file: File; url: string }

const accepted = /^image\/(png|jpe?g|gif|webp)$/
const maxSize = 10 * 1024 * 1024
const maxImages = 10

const hasFiles = (event: DragEvent) => [...(event.dataTransfer?.types ?? [])].includes('Files')

function useImageFilter() {
    const { t } = useTrans()

    return (files: File[], room: number, limitMessage: string) => {
        const valid = files.filter((file) => accepted.test(file.type))
        const small = valid.filter((file) => file.size <= maxSize)

        if (valid.length < files.length) {
            toast.error(t('Only PNG, JPG, GIF and WebP images can be added here'))
        }

        if (small.length < valid.length) {
            toast.error(t('Images must be 10 MB or smaller'))
        }

        if (small.length > room) {
            toast.error(limitMessage)
        }

        return small.slice(0, Math.max(0, room))
    }
}

function useImageDrop(element: HTMLElement | null, onFiles: (files: File[]) => void) {
    const [dragging, setDragging] = useState(false)
    const onFilesRef = useRef(onFiles)

    useEffect(() => {
        onFilesRef.current = onFiles
    })

    useEffect(() => {
        if (!element) {
            return
        }

        const over = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return
            }

            event.preventDefault()
            event.stopPropagation()
            setDragging(true)

            if (event.dataTransfer) {
                event.dataTransfer.dropEffect = 'copy'
            }
        }

        const leave = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return
            }

            event.stopPropagation()

            if (!(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) {
                setDragging(false)
            }
        }

        const drop = (event: DragEvent) => {
            if (!hasFiles(event)) {
                return
            }

            event.preventDefault()
            event.stopPropagation()
            setDragging(false)
            onFilesRef.current([...(event.dataTransfer?.files ?? [])])
        }

        const paste = (event: ClipboardEvent) => {
            const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith('image/'))

            if (files.length === 0) {
                return
            }

            event.preventDefault()
            event.stopPropagation()
            onFilesRef.current(files)
        }

        element.addEventListener('dragenter', over)
        element.addEventListener('dragover', over)
        element.addEventListener('dragleave', leave)
        element.addEventListener('drop', drop)
        element.addEventListener('paste', paste)

        return () => {
            element.removeEventListener('dragenter', over)
            element.removeEventListener('dragover', over)
            element.removeEventListener('dragleave', leave)
            element.removeEventListener('drop', drop)
            element.removeEventListener('paste', paste)
        }
    }, [element])

    return dragging
}

export function useCommentImages(element: HTMLElement | null, scope: number | null) {
    const { t } = useTrans()
    const filter = useImageFilter()
    const [images, setImages] = useState<PendingImage[]>([])
    const [currentScope, setCurrentScope] = useState(scope)
    const nextKey = useRef(0)
    const current = useRef(images)

    if (scope !== currentScope) {
        setCurrentScope(scope)
        setImages([])
    }

    const add = (files: File[]) => {
        const added = filter(
            files,
            maxImages - images.length,
            t('You can add up to :count images to a comment', { count: maxImages }),
        ).map((file) => ({ key: nextKey.current++, file, url: URL.createObjectURL(file) }))

        if (added.length > 0) {
            setImages([...images, ...added])
        }
    }

    const remove = (key: number) => {
        images.filter((item) => item.key === key).forEach((item) => URL.revokeObjectURL(item.url))
        setImages(images.filter((item) => item.key !== key))
    }

    const clear = () => {
        images.forEach((image) => URL.revokeObjectURL(image.url))
        setImages([])
    }

    const dragging = useImageDrop(element, add)

    useEffect(() => {
        current.current = images
    })

    useEffect(() => () => current.current.forEach((image) => URL.revokeObjectURL(image.url)), [])

    return { images, dragging, add, remove, clear }
}

export function ImagePickerButton({
    onFiles,
    className,
    label,
    test,
}: Readonly<{ onFiles: (files: File[]) => void; className?: string; label?: string; test: string }>) {
    const { t } = useTrans()
    const picker = useRef<HTMLInputElement>(null)

    return (
        <>
            <input
                ref={picker}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                multiple
                hidden
                onChange={(event) => {
                    onFiles([...(event.target.files ?? [])])
                    event.target.value = ''
                }}
                data-test={test}
            />
            <button
                type="button"
                onClick={() => picker.current?.click()}
                aria-label={t('Add images')}
                title={t('Add images')}
                className={cn(
                    'grid size-7 place-items-center rounded border border-border text-muted-foreground hover:bg-column hover:text-foreground',
                    label && 'flex w-auto gap-1.5 px-2.5 text-sm text-foreground',
                    className,
                )}
            >
                <ImagePlus className="size-4" />
                {label}
            </button>
        </>
    )
}

export function PendingImages({
    images,
    onRemove,
}: Readonly<{ images: PendingImage[]; onRemove: (key: number) => void }>) {
    const { t } = useTrans()

    if (images.length === 0) {
        return null
    }

    return (
        <ul className="mt-2 flex flex-wrap gap-2" data-test="comment-pending-images">
            {images.map((image) => (
                <li
                    key={image.key}
                    className="relative size-16 overflow-hidden rounded-md border border-border bg-column"
                >
                    <img src={image.url} alt={image.file.name} className="size-full object-cover" />
                    <button
                        type="button"
                        onClick={() => onRemove(image.key)}
                        aria-label={t('Remove :name', { name: image.file.name })}
                        title={t('Remove')}
                        className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-card text-foreground shadow-[0_1px_4px_rgb(0_0_0/0.3)] hover:text-destructive"
                    >
                        <X className="size-3" />
                    </button>
                </li>
            ))}
        </ul>
    )
}

export function ImageGallery({
    images,
    onRemove,
    large = false,
    test,
}: Readonly<{ images: Attachment[]; onRemove?: (image: Attachment) => void; large?: boolean; test: string }>) {
    const { t } = useTrans()
    const size = useFileSize()
    const [previewing, setPreviewing] = useState<number | null>(null)

    if (images.length === 0) {
        return null
    }

    return (
        <>
            <ul className="my-1.5 flex flex-wrap gap-2" data-test={test}>
                {images.map((image, index) => (
                    <li key={image.id} className="group relative">
                        <button
                            type="button"
                            onClick={() => setPreviewing(index)}
                            aria-label={t('Preview :name', { name: image.name })}
                            className={cn(
                                'block h-28 max-w-60 overflow-hidden rounded-md border border-border bg-column hover:border-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link',
                                large && 'h-40 max-w-80',
                            )}
                        >
                            <img src={image.url} alt="" loading="lazy" className="h-full w-auto object-cover" />
                        </button>
                        {onRemove && (
                            <button
                                type="button"
                                onClick={() => onRemove(image)}
                                aria-label={t('Delete :name', { name: image.name })}
                                title={t('Delete')}
                                className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-card text-foreground opacity-0 shadow-[0_1px_4px_rgb(0_0_0/0.3)] transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:text-destructive pointer-coarse:opacity-100"
                                data-test="description-image-delete"
                            >
                                <Trash2 className="size-3.75" />
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {previewing !== null && images[previewing] && (
                <Preview
                    attachments={images}
                    index={previewing}
                    onIndexChange={setPreviewing}
                    onClose={() => setPreviewing(null)}
                    size={size}
                />
            )}
        </>
    )
}

export function useDescriptionImages(
    target: { project: number; issue: number } | null,
    images: Attachment[],
    element: HTMLElement | null,
) {
    const { t, choice } = useTrans()
    const filter = useImageFilter()
    const [progress, setProgress] = useState<number | null>(null)
    const options = { preserveScroll: true, preserveState: true, preserveUrl: true, async: true }

    const showError = (errors: Record<string, string>) => {
        const message = Object.values(errors)[0]

        if (message) {
            toast.error(message)
        }
    }

    const upload = (files: File[]) => {
        if (!target) {
            return
        }

        const accepted = filter(files, maxImages, t('You can add up to :count images at a time', { count: maxImages }))

        if (accepted.length === 0) {
            return
        }

        router.post(
            DescriptionImageController.store(target).url,
            { images: accepted },
            {
                ...options,
                forceFormData: true,
                onProgress: (event) => setProgress(event?.percentage ?? null),
                onSuccess: () => toast.success(choice(':count image added', ':count images added', accepted.length)),
                onError: showError,
                onFinish: () => setProgress(null),
            },
        )
    }

    const remove = (image: Attachment) => {
        if (target) {
            router.delete(DescriptionImageController.destroy({ ...target, description_image: image.id }).url, {
                ...options,
                onSuccess: () => toast.success(t(':name deleted', { name: image.name })),
                onError: showError,
            })
        }
    }

    const dragging = useImageDrop(target ? element : null, upload)

    return { images, upload, remove, progress, dragging }
}
