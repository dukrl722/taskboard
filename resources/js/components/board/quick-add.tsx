import { CornerDownLeft, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { issueTypes, TypeIcon } from '@/components/board/icons'
import type { IssueType, Person } from '@/components/board/types'
import PersonAvatar from '@/components/person-avatar'
import { useTrans } from '@/lib/i18n'

type Props = {
    people: Person[]
    type: IssueType
    assignee: number | null
    onTypeChange: (type: IssueType) => void
    onAssigneeChange: (assignee: number | null) => void
    onSubmit: (title: string, done: () => void) => void
    onClose: () => void
}

const pickerClass =
    'inline-flex h-7.5 min-w-7.5 items-center justify-center gap-1 rounded px-1.25 text-muted-foreground hover:bg-column hover:text-foreground aria-expanded:bg-column aria-expanded:text-foreground'

const optionClass =
    'flex min-h-8.5 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm whitespace-nowrap text-foreground hover:bg-column aria-pressed:font-semibold aria-pressed:text-link aria-pressed:after:ml-auto aria-pressed:after:content-["✓"]'

const menuClass =
    'absolute top-[calc(100%+4px)] left-0 z-30 grid min-w-47.5 gap-px rounded-lg border border-border bg-card p-1 shadow-[0_10px_30px_rgb(5_12_30/0.3)]'

function Unassigned() {
    return (
        <span className="grid size-5.5 place-items-center rounded-full bg-border text-muted-foreground">
            <User aria-hidden="true" className="size-3.5" />
        </span>
    )
}

export default function QuickAdd({
    people,
    type,
    assignee,
    onTypeChange,
    onAssigneeChange,
    onSubmit,
    onClose,
}: Readonly<Props>) {
    const { t } = useTrans()
    const [title, setTitle] = useState('')
    const [open, setOpen] = useState<'type' | 'assignee' | null>(null)
    const box = useRef<HTMLDivElement>(null)
    const field = useRef<HTMLTextAreaElement>(null)
    const person = people.find((candidate) => candidate.id === assignee)
    const typeName = t(issueTypes.find((candidate) => candidate.value === type)?.name ?? '')

    useEffect(() => {
        field.current?.focus()
    }, [])

    useEffect(() => {
        const onPointer = (event: MouseEvent) => {
            if (!box.current?.contains(event.target as Node) && field.current?.value.trim() === '') {
                onClose()
            }
        }

        document.addEventListener('mousedown', onPointer)

        return () => document.removeEventListener('mousedown', onPointer)
    }, [onClose])

    const submit = () => {
        if (title.trim() === '') {
            return
        }

        onSubmit(title.trim(), () => {
            setTitle('')
            field.current?.focus()
        })
    }

    return (
        <div ref={box} className="rounded-lg border-2 border-link bg-card px-2 pt-2 pb-1.5">
            <textarea
                ref={field}
                rows={2}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        submit()
                    }

                    if (event.key === 'Escape') {
                        onClose()
                    }
                }}
                placeholder={t('What needs to be done?')}
                aria-label={t('New item title')}
                className="min-h-11 w-full resize-none border-0 bg-transparent px-1 py-0.5 text-[15px]/[1.4] text-foreground outline-0 placeholder:text-muted-foreground"
                data-test="quick-add-title"
            />
            <div className="mt-1 flex items-center gap-0.5">
                <div className="relative">
                    <button
                        type="button"
                        className={pickerClass}
                        aria-expanded={open === 'type'}
                        aria-label={t('Work type: :type', { type: typeName })}
                        title={t('Work type: :type', { type: typeName })}
                        onClick={() => setOpen(open === 'type' ? null : 'type')}
                    >
                        <TypeIcon type={type} />
                        <svg
                            viewBox="0 0 16 16"
                            className="size-3.5 fill-none stroke-current stroke-[1.5]"
                            aria-hidden="true"
                        >
                            <path d="M4 6l4 4 4-4" />
                        </svg>
                    </button>
                    {open === 'type' && (
                        <div className={menuClass}>
                            {issueTypes.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className={optionClass}
                                    aria-pressed={option.value === type}
                                    onClick={() => {
                                        onTypeChange(option.value)
                                        setOpen(null)
                                        field.current?.focus()
                                    }}
                                >
                                    <TypeIcon type={option.value} /> {t(option.name)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div className="relative">
                    <button
                        type="button"
                        className={pickerClass}
                        aria-expanded={open === 'assignee'}
                        aria-label={t('Assignee: :name', { name: person?.name ?? t('Unassigned') })}
                        title={t('Assignee: :name', { name: person?.name ?? t('Unassigned') })}
                        onClick={() => setOpen(open === 'assignee' ? null : 'assignee')}
                    >
                        {person ? (
                            <PersonAvatar person={person} className="size-5.5 border-0 text-[10px]" />
                        ) : (
                            <Unassigned />
                        )}
                    </button>
                    {open === 'assignee' && (
                        <div className={menuClass}>
                            <button
                                type="button"
                                className={optionClass}
                                aria-pressed={assignee === null}
                                onClick={() => {
                                    onAssigneeChange(null)
                                    setOpen(null)
                                    field.current?.focus()
                                }}
                            >
                                <Unassigned /> {t('Unassigned')}
                            </button>
                            {people
                                .filter((option) => option.assignable)
                                .map((option) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        className={optionClass}
                                        aria-pressed={option.id === assignee}
                                        onClick={() => {
                                            onAssigneeChange(option.id)
                                            setOpen(null)
                                            field.current?.focus()
                                        }}
                                    >
                                        <PersonAvatar person={option} className="size-5.5 border-0 text-[10px]" />{' '}
                                        {option.name}
                                    </button>
                                ))}
                        </div>
                    )}
                </div>
                <span className="flex-1" />
                <button
                    type="button"
                    disabled={title.trim() === ''}
                    onClick={submit}
                    aria-label={t('Create item')}
                    title={t('Create (Enter)')}
                    className="grid size-7.5 place-items-center rounded bg-primary text-white disabled:cursor-default disabled:bg-border disabled:text-muted-foreground"
                    data-test="quick-add-submit"
                >
                    <CornerDownLeft aria-hidden="true" className="size-3.75" />
                </button>
            </div>
        </div>
    )
}
