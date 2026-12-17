import type { ReactNode } from 'react'
import { Children, Fragment } from 'react'

export default function AuthLinks({ children }: Readonly<{ children: ReactNode }>) {
    const links = Children.toArray(children)

    return (
        <p className="mt-4.5 flex flex-wrap justify-center gap-2 text-sm text-muted-foreground">
            {links.map((link, position) => (
                <Fragment key={(link as { key?: string }).key}>
                    {position > 0 && <span aria-hidden="true">•</span>}
                    {link}
                </Fragment>
            ))}
        </p>
    )
}
