import { router } from '@inertiajs/react'
import { Camera } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import AvatarController from '@/actions/App/Http/Controllers/Settings/AvatarController'
import { buttonClass } from '@/components/board/menu'
import UserAvatar from '@/components/user-avatar'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const accepted = /^image\/(png|jpe?g|gif|webp)$/
const maxSize = 5 * 1024 * 1024

export default function AvatarPicker({ user }: Readonly<{ user: { name: string; avatar_url?: string | null } }>) {
    const { t } = useTrans()
    const picker = useRef<HTMLInputElement>(null)
    const [busy, setBusy] = useState(false)
    const options = {
        preserveScroll: true,
        onStart: () => setBusy(true),
        onFinish: () => setBusy(false),
        onError: (errors: Record<string, string>) => {
            const message = Object.values(errors)[0]

            if (message) {
                toast.error(message)
            }
        },
    }

    const upload = (file: File | undefined) => {
        if (!file) {
            return
        }

        if (!accepted.test(file.type)) {
            toast.error(t('Choose a PNG, JPG, GIF or WebP image'))

            return
        }

        if (file.size > maxSize) {
            toast.error(t('The photo must be 5 MB or smaller'))

            return
        }

        router.post(
            AvatarController.update().url,
            { _method: 'put', avatar: file },
            { ...options, forceFormData: true },
        )
    }

    return (
        <div className="flex flex-wrap items-center gap-3.5">
            <button
                type="button"
                onClick={() => picker.current?.click()}
                disabled={busy}
                aria-label={t('Change photo')}
                className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
            >
                <UserAvatar user={user} className="size-16 text-xl" />
                <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
                    <Camera aria-hidden="true" className="size-5" />
                </span>
            </button>
            <input
                ref={picker}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                hidden
                onChange={(event) => {
                    upload(event.target.files?.[0])
                    event.target.value = ''
                }}
                data-test="avatar-input"
            />
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={() => picker.current?.click()}
                    disabled={busy}
                    className={cn(buttonClass, 'h-8 px-3 text-sm')}
                >
                    {user.avatar_url ? t('Change photo') : t('Upload photo')}
                </button>
                {user.avatar_url && (
                    <button
                        type="button"
                        onClick={() => router.delete(AvatarController.destroy().url, options)}
                        disabled={busy}
                        className={cn(buttonClass, 'h-8 px-3 text-sm text-destructive')}
                        data-test="avatar-remove"
                    >
                        {t('Remove photo')}
                    </button>
                )}
            </div>
        </div>
    )
}
