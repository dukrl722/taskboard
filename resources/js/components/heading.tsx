type Props = {
    title: string
    description?: string
    variant?: 'default' | 'small'
}

export default function Heading({ title, description, variant = 'default' }: Readonly<Props>) {
    if (variant === 'small') {
        return (
            <header>
                <h2 className="mb-1 text-lg font-semibold">{title}</h2>
                {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
            </header>
        )
    }

    return (
        <header>
            <h1 className="mt-1 mb-1.5 text-[28px]/[1.2] font-semibold">{title}</h1>
            {description && <p className="mb-5.5 text-sm text-muted-foreground">{description}</p>}
        </header>
    )
}
