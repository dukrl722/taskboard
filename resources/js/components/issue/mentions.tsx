import { Fragment, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'

import type { Person } from '@/components/board/types'
import PersonAvatar from '@/components/person-avatar'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const escape = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

const queryAt = (text: string, caret: number): string | null => {
    const match = /(?:^|\s)@([^\s@]*)$/.exec(text.slice(0, caret))

    return match ? match[1] : null
}

export function MentionText({ text, people, meId }: Readonly<{ text: string; people: Person[]; meId: number }>) {
    const names = people
        .filter((person) => person.mentionable)
        .toSorted((first, second) => second.name.length - first.name.length)

    if (names.length === 0 || !text.includes('@')) {
        return text
    }

    const pattern = new RegExp(`(@(?:${names.map((person) => escape(person.name)).join('|')}))(?![\\p{L}\\p{N}_])`, 'u')

    const pieces = text.split(pattern)
    const offsets = pieces.map((_, position) => pieces.slice(0, position).join('').length)

    return pieces.map((piece, position) => {
        const person = piece.startsWith('@') ? names.find((candidate) => `@${candidate.name}` === piece) : undefined
        const key = `${offsets[position]}-${piece}`

        return person ? (
            <span
                key={key}
                className={cn(
                    'rounded px-0.75 font-semibold text-link',
                    person.id === meId ? 'bg-link/24' : 'bg-link/12',
                )}
            >
                {piece}
            </span>
        ) : (
            <Fragment key={key}>{piece}</Fragment>
        )
    })
}

export function useMentionPicker({
    people,
    value,
    onChange,
    field,
}: Readonly<{
    people: Person[]
    value: string
    onChange: (value: string) => void
    field: RefObject<HTMLTextAreaElement | null>
}>) {
    const [query, setQuery] = useState<string | null>(null)
    const [active, setActive] = useState(0)

    const matches =
        query === null
            ? []
            : people
                  .filter(
                      (person) =>
                          person.mentionable &&
                          person.name
                              .toLowerCase()
                              .split(' ')
                              .some((word) => word.startsWith(query.toLowerCase())),
                  )
                  .slice(0, 5)

    const track = (text: string, caret: number) => {
        const next = queryAt(text, caret)

        if (next !== query) {
            setActive(0)
        }

        setQuery(next)
    }

    const pick = (person: Person) => {
        const caret = field.current?.selectionStart ?? value.length
        const before = value.slice(0, caret).replace(/@([^\s@]*)$/, `@${person.name} `)

        onChange(before + value.slice(caret))
        setQuery(null)

        requestAnimationFrame(() => {
            field.current?.focus()
            field.current?.setSelectionRange(before.length, before.length)
        })
    }

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
        if (matches.length === 0) {
            return false
        }

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setActive((active + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)

            return true
        }

        if (event.key === 'Enter' || event.key === 'Tab') {
            event.preventDefault()
            pick(matches[Math.min(active, matches.length - 1)])

            return true
        }

        if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            setQuery(null)

            return true
        }

        return false
    }

    return { matches, active: Math.min(active, Math.max(matches.length - 1, 0)), track, pick, onKeyDown }
}

export function MentionList({
    matches,
    active,
    onPick,
}: Readonly<{ matches: Person[]; active: number; onPick: (person: Person) => void }>) {
    const { t } = useTrans()

    if (matches.length === 0) {
        return null
    }

    return (
        <div
            aria-label={t('People to mention')}
            className="absolute top-full left-0 z-20 mt-1 grid min-w-57.5 gap-px rounded-lg border border-border bg-card p-1 shadow-[0_10px_30px_rgb(5_12_30/0.25)]"
            data-test="mention-list"
        >
            {matches.map((person, index) => (
                <button
                    key={person.id}
                    type="button"
                    data-active={index === active}
                    onMouseDown={(event) => {
                        event.preventDefault()
                        onPick(person)
                    }}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-foreground hover:bg-column data-[active=true]:bg-column"
                >
                    <PersonAvatar person={person} className="size-6 border-0 text-[10px]" />
                    {person.name}
                </button>
            ))}
        </div>
    )
}
