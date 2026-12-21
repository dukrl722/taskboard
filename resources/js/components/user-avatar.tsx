import { useInitials } from '@/hooks/use-initials'
import { cn } from '@/lib/utils'

type Props = {
    user: { name: string; avatar_url?: string | null }
    className?: string
}

export default function UserAvatar({ user, className }: Readonly<Props>) {
    const getInitials = useInitials()

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-xs font-bold text-white',
                className,
            )}
        >
            {getInitials(user.name)}
            {user.avatar_url && (
                <img src={user.avatar_url} alt="" className="absolute inset-0 size-full object-cover" />
            )}
        </span>
    )
}
