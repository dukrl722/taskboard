import { useInitials } from '@/hooks/use-initials'
import { cn } from '@/lib/utils'
import type { User } from '@/types'

type Props = {
    user: Pick<User, 'name'>
    className?: string
}

export default function UserAvatar({ user, className }: Readonly<Props>) {
    const getInitials = useInitials()

    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-white',
                className,
            )}
        >
            {getInitials(user.name)}
        </span>
    )
}
