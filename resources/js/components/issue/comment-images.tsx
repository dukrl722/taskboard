import { ImagePlus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import type { Attachment } from '@/components/board/types'
import { Preview, useFileSize } from '@/components/issue/attachments-section'
import { useTrans } from '@/lib/i18n'

export type PendingImage = { key: number; file: File; url: string }

const accepted = /^image\/(png|jpe?g|gif|webp)$/
const maxSize = 10 * 1024 * 1024
const maxImages = 10

const hasFiles = (event: DragEvent) => [...(event.dataTransfer?.types ?? [])].includes('Files')

export function useCommentImages(element: HTMLElement | null, scope: number | null) {
    const { t } = useTrans()
    const [images, setImages] = useState<PendingImage[]>([])
    const [dragging, setDragging] = useState(false)
    const [currentScope, setCurrentScope] = useState(scope)
    const nextKey = useRef(0)
    const current = useRef(images)

    if (scope !== currentScope) {
        setCurrentScope(scope)
        setImages([])
    }

    const add = (files: File[]) => {
        const valid = files.filter((file) => accepted.test(file.type))
        const small = valid.filter((file) => file.size <= maxSize)
        const room = Math.max(0, maxImages - images.length)

        if (valid.length < files.length) {
            toast.error(t('Only PNG, JPG, GIF and WebP images can go in a comment'))
        }

        if (small.length < valid.length) {
            toast.error(t('Images must be 10 MB or smaller'))
        }

        if (small.length > room) {
            toast.error(t('You can add up to :count images to a comment', { count: maxImages }))
        }

        const added = small.slice(0, room).map((file) => ({
            key: nextKey.current++,
            file,
            url: URL.createObjectURL(file),
        }))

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

    const addRef = useRef(add)

    useEffect(() => {
        addRef.current = add
        current.current = images
    })

    useEffect(() => () => current.current.forEach((image) => URL.revokeObjectURL(image.url)), [])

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
            addRef.current([...(event.dataTransfer?.files ?? [])])
        }

        const paste = (event: ClipboardEvent) => {
            const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith('image/'))

            if (files.length === 0) {
                return
            }

            event.preventDefault()
            event.stopPropagation()
            addRef.current(files)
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

    return { images, dragging, add, remove, clear }
}

export function CommentImageButton({ onFiles }: Readonly<{ onFiles: (files: File[]) => void }>) {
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
                data-test="comment-image-input"
            />
            <button
                type="button"
                onClick={() => picker.current?.click()}
                aria-label={t('Add images')}
                title={t('Add images')}
                className="grid size-7 place-items-center rounded border border-border text-muted-foreground hover:bg-column hover:text-foreground"
            >
                <ImagePlus className="size-4" />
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

export function CommentImages({ images }: Readonly<{ images: Attachment[] }>) {
    const { t } = useTrans()
    const size = useFileSize()
    const [previewing, setPreviewing] = useState<number | null>(null)

    if (images.length === 0) {
        return null
    }

    return (
        <>
            <ul className="my-1.5 flex flex-wrap gap-2" data-test="comment-images">
                {images.map((image, index) => (
                    <li key={image.id}>
                        <button
                            type="button"
                            onClick={() => setPreviewing(index)}
                            aria-label={t('Preview :name', { name: image.name })}
                            className="block h-28 max-w-60 overflow-hidden rounded-md border border-border bg-column hover:border-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                        >
                            <img src={image.url} alt="" loading="lazy" className="h-full w-auto object-cover" />
                        </button>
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
