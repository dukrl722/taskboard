import type { ComponentProps } from 'react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export default function FieldInput({ className, ...props }: Readonly<ComponentProps<typeof Input>>) {
    return (
        <Input
            className={cn(
                'h-10 rounded-sm border-border bg-background px-2.5 text-sm shadow-none placeholder:text-muted-foreground focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-link aria-invalid:border-destructive',
                className,
            )}
            {...props}
        />
    )
}
