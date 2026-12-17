import { Link } from '@inertiajs/react'
import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type Props = ComponentProps<typeof Link>

export default function TextLink({ className = '', children, ...props }: Readonly<Props>) {
    return (
        <Link className={cn('text-link no-underline hover:underline', className)} {...props}>
            {children}
        </Link>
    )
}
