export default function AuthStatus({ message }: Readonly<{ message?: string }>) {
    return message ? (
        <output className="mb-3.5 block rounded-md bg-column px-2.5 py-2 text-xs text-muted-foreground">
            {message}
        </output>
    ) : null
}
