import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

type Props = {
    label: string
    trigger: React.ReactNode
    align?: 'left' | 'right'
    wide?: boolean
    iconOnly?: boolean
    test?: string
    children: React.ReactNode | ((close: () => void) => React.ReactNode)
}

export const buttonClass =
    'inline-flex h-9.5 items-center gap-1.75 rounded-md border border-border bg-background px-3 text-[15px] font-medium text-foreground hover:bg-column aria-expanded:bg-column disabled:cursor-default disabled:opacity-45'

export const menuItemClass =
    'flex min-h-9.5 w-full items-center gap-2 rounded-md px-2.5 text-left text-[15px] whitespace-nowrap text-foreground hover:bg-column disabled:cursor-default disabled:opacity-45 aria-pressed:font-semibold aria-pressed:text-link aria-pressed:after:ml-auto aria-pressed:after:content-["✓"]'

export const menuHeadingClass = 'm-0 px-2 pt-1.5 pb-1 text-[13px] font-semibold text-muted-foreground'

export default function Menu({
    label,
    trigger,
    align = 'left',
    wide = false,
    iconOnly = false,
    test,
    children,
}: Readonly<Props>) {
    const [open, setOpen] = useState(false)
    const root = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) {
            return
        }

        const onPointer = (event: MouseEvent) => {
            if (!root.current?.contains(event.target as Node)) {
                setOpen(false)
            }
        }
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false)
            }
        }

        document.addEventListener('mousedown', onPointer)
        document.addEventListener('keydown', onKey)

        return () => {
            document.removeEventListener('mousedown', onPointer)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    const close = () => setOpen(false)

    return (
        <div ref={root} className="relative">
            <button
                type="button"
                className={cn(buttonClass, iconOnly && 'w-9.5 justify-center px-0')}
                aria-expanded={open}
                aria-label={iconOnly ? label : undefined}
                title={iconOnly ? label : undefined}
                onClick={() => setOpen(!open)}
                data-test={test}
            >
                {trigger}
            </button>
            {open && (
                <div
                    className={cn(
                        'absolute top-[calc(100%+6px)] z-20 grid min-w-62.5 gap-0.5 rounded-lg border border-border bg-card p-1.5 shadow-[0_10px_30px_rgb(5_12_30/0.25)]',
                        align === 'right' ? 'right-0' : 'left-0',
                        wide && 'min-w-70',
                    )}
                >
                    {typeof children === 'function' ? children(close) : children}
                </div>
            )}
        </div>
    )
}
