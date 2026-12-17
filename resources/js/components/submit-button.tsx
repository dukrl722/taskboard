import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

type Props = ComponentProps<typeof Button> & {
    processing?: boolean
}

export default function SubmitButton({ processing = false, className, children, ...props }: Readonly<Props>) {
    return (
        <Button
            type="submit"
            disabled={processing}
            className={cn(
                'h-10 rounded-md text-sm font-medium shadow-none hover:bg-primary hover:brightness-110',
                className,
            )}
            {...props}
        >
            {processing && <Spinner />}
            {children}
        </Button>
    )
}
