import type { ReactNode } from 'react'

import InputError from '@/components/input-error'

type Props = {
    label: string
    htmlFor: string
    error?: string
    children: ReactNode
}

export default function Field({ label, htmlFor, error, children }: Readonly<Props>) {
    return (
        <div className="mb-3.5 grid gap-1.5">
            <label htmlFor={htmlFor} className="text-xs font-semibold text-muted-foreground">
                {label}
            </label>
            {children}
            <InputError message={error} />
        </div>
    )
}
