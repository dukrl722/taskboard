import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

export default function InputError({
    message,
    className = '',
    ...props
}: Readonly<HTMLAttributes<HTMLParagraphElement> & { message?: string }>) {
    return message ? (
        <p role="alert" {...props} className={cn('text-[13px] text-destructive', className)}>
            {message}
        </p>
    ) : null
}
