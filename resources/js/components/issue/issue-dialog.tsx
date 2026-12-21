import { router, usePage } from '@inertiajs/react'
import { Fragment, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import CommentController from '@/actions/App/Http/Controllers/CommentController'
import IssueController from '@/actions/App/Http/Controllers/IssueController'
import IssueReleaseController from '@/actions/App/Http/Controllers/IssueReleaseController'
import SubtaskController from '@/actions/App/Http/Controllers/SubtaskController'
import StatusSelect from '@/components/backlog/status-select'
import { ago } from '@/components/board/dates'
import { issueTypes, labelColor, PriorityIcon, priorityOptions, TypeIcon } from '@/components/board/icons'
import Menu, { buttonClass, menuItemClass } from '@/components/board/menu'
import type { Can, Column, Epic, IssueDetail, IssueType, Person, Sprint } from '@/components/board/types'
import { EpicSquare, EpicTag } from '@/components/epic/epic-tag'
import AttachmentsSection, { useAttachmentUpload } from '@/components/issue/attachments-section'
import DevelopmentSection from '@/components/issue/development-section'
import {
    ImageGallery,
    ImagePickerButton,
    PendingImages,
    useCommentImages,
    useDescriptionImages,
} from '@/components/issue/issue-images'
import { MentionList, MentionText, useMentionPicker } from '@/components/issue/mentions'
import NativeSelect from '@/components/native-select'
import PersonAvatar from '@/components/person-avatar'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Fields = {
    title: string
    description: string
    type: IssueType
    priority: 1 | 2 | 3
    points: string
    labels: string[]
    due_on: string
    assignee_id: number | null
    reporter_id: number | null
    column_id: number
    sprint_id: number | null
    epic_id: number | null
}

type Props = {
    project: { id: number; name: string }
    issue: IssueDetail | null
    defaults: { column_id: number; sprint_id: number | null; epic_id?: number | null }
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    people: Person[]
    epics: Epic[]
    sprints: Pick<Sprint, 'id' | 'name' | 'status'>[]
    can: Can
    onClose: () => void
    onOpenEpic?: (epic: Epic) => void
}

const fieldNames: Record<string, string> = {
    title: 'Summary',
    description: 'Description',
    type: 'Work type',
    priority: 'Priority',
    points: 'Story point estimate',
    labels: 'Labels',
    due_on: 'Due date',
    assignee_id: 'Assignee',
    reporter_id: 'Reporter',
    column_id: 'Status',
    sprint_id: 'Sprint',
    epic_id: 'Epic',
    releases: 'Fix versions',
}

const fromIssue = (issue: IssueDetail): Fields => ({
    title: issue.title,
    description: issue.description ?? '',
    type: issue.type,
    priority: issue.priority,
    points: issue.points ? String(issue.points) : '',
    labels: issue.labels,
    due_on: issue.due_on ?? '',
    assignee_id: issue.assignee_id,
    reporter_id: issue.reporter_id,
    column_id: issue.column_id,
    sprint_id: issue.sprint_id,
    epic_id: issue.epic_id,
})

const iconButton =
    'grid size-8.5 shrink-0 place-items-center rounded-md border border-border text-lg/none text-foreground hover:bg-column aria-expanded:bg-column'
const inlineInput =
    'h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground hover:bg-column focus:border-link focus:bg-background focus:outline-0'
const fieldInput =
    'h-8 w-full min-w-0 rounded border border-transparent bg-transparent px-1.5 text-sm text-foreground hover:bg-column focus:border-link focus:outline-0 [&_option]:bg-card'

const firstError = (errors: Record<string, string>) => {
    const message = Object.values(errors)[0]

    if (message) {
        toast.error(message)
    }
}

const fill = (line: string, parts: Record<string, React.ReactNode>) =>
    line
        .split(/(:\w+)/)
        .filter(Boolean)
        .map((piece) => (
            <Fragment key={piece}>
                {piece.startsWith(':') && piece.slice(1) in parts ? parts[piece.slice(1)] : piece}
            </Fragment>
        ))

function Chevron() {
    return (
        <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="size-4 fill-none stroke-current stroke-[1.6] text-muted-foreground transition-transform group-aria-[expanded=false]:-rotate-90"
        >
            <path d="M4 6l4 4 4-4" />
        </svg>
    )
}

function Section({
    title,
    open,
    onToggle,
    extra,
    actions,
    children,
}: Readonly<{
    title: string
    open: boolean
    onToggle: () => void
    extra?: React.ReactNode
    actions?: React.ReactNode
    children: React.ReactNode
}>) {
    return (
        <section className="mt-4.5">
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={onToggle}
                    className="group flex min-h-8 flex-1 items-center gap-1.5 py-1 text-base font-semibold text-foreground"
                >
                    <Chevron />
                    {title}
                    {extra}
                </button>
                {actions}
            </div>
            {open && <div className="pt-1.5 pl-5.5 max-[820px]:pl-0">{children}</div>}
        </section>
    )
}

function FixVersions({
    releases,
    options,
    onChange,
}: Readonly<{
    releases: { id: number; name: string }[]
    options: { id: number; name: string }[]
    onChange: (ids: number[]) => void
}>) {
    const { t } = useTrans()
    const ids = releases.map((release) => release.id)
    const available = options.filter((option) => !ids.includes(option.id))

    return (
        <>
            {releases.map((release) => (
                <span
                    key={release.id}
                    className="inline-flex min-h-6 items-center gap-0.5 rounded border border-border py-0 pr-0.5 pl-1.5 text-xs"
                >
                    {release.name}
                    <button
                        type="button"
                        onClick={() => onChange(ids.filter((id) => id !== release.id))}
                        aria-label={t('Remove fix version :name', { name: release.name })}
                        data-edit
                        className="size-5 rounded-[3px] text-[13px] text-muted-foreground hover:bg-column hover:text-foreground"
                    >
                        ×
                    </button>
                </span>
            ))}
            {available.length > 0 ? (
                <NativeSelect
                    value=""
                    onChange={(event) => onChange([...ids, Number(event.target.value)])}
                    aria-label={t('Add fix version')}
                    data-edit
                    variant="ghost"
                    className="flex-1 text-muted-foreground"
                    data-test="issue-add-release"
                >
                    <option value="">{releases.length > 0 ? t('+ Add') : t('Add a version')}</option>
                    {available.map((option) => (
                        <option key={option.id} value={option.id}>
                            {option.name}
                        </option>
                    ))}
                </NativeSelect>
            ) : (
                releases.length === 0 && <span className="text-sm text-muted-foreground">{t('None')}</span>
            )}
        </>
    )
}

export default function IssueDialog({
    project,
    issue,
    defaults,
    columns,
    people,
    epics,
    sprints,
    can,
    onClose,
    onOpenEpic,
}: Readonly<Props>) {
    const trans = useTrans()
    const { t } = trans
    const dialog = useRef<HTMLDialogElement>(null)
    const titleField = useRef<HTMLTextAreaElement>(null)
    const closeButton = useRef<HTMLButtonElement>(null)
    const commentField = useRef<HTMLTextAreaElement>(null)
    const draftKey = useRef(0)
    const me = usePage().props.auth.user

    const blank: Fields = {
        title: '',
        description: '',
        type: 'story',
        priority: 2,
        points: '',
        labels: [],
        due_on: '',
        assignee_id: null,
        reporter_id: me.id,
        column_id: defaults.column_id,
        sprint_id: defaults.sprint_id,
        epic_id: defaults.epic_id ?? null,
    }

    const [openedNew] = useState(issue === null)
    const [typing, setTyping] = useState<'title' | 'description' | null>(null)
    const [source, setSource] = useState(issue)
    const [fields, setFields] = useState<Fields>(issue ? fromIssue(issue) : blank)
    const [draftSubtasks, setDraftSubtasks] = useState<{ key: number; title: string; done: boolean }[]>([])
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
    const [activity, setActivity] = useState<'all' | 'comments' | 'history'>('all')
    const [label, setLabel] = useState('')
    const [subtask, setSubtask] = useState('')
    const [comment, setComment] = useState('')
    const mentions = useMentionPicker({ people, value: comment, onChange: setComment, field: commentField })
    const picker = useRef<HTMLInputElement>(null)

    if (issue !== source) {
        setSource(issue)

        if (issue) {
            const next = fromIssue(issue)

            setFields({
                ...next,
                title: typing === 'title' ? fields.title : next.title,
                description: typing === 'description' ? fields.description : next.description,
            })
        }
    }

    useEffect(() => {
        dialog.current?.showModal()

        if (openedNew) {
            titleField.current?.focus()
        } else {
            closeButton.current?.focus()
        }
    }, [openedNew])

    const isNew = issue === null
    const target = issue ? { project: project.id, issue: issue.id } : null
    const [composer, setComposer] = useState<HTMLDivElement | null>(null)
    const commentImages = useCommentImages(composer, issue?.id ?? null)
    const [descriptionBox, setDescriptionBox] = useState<HTMLDivElement | null>(null)
    const descriptionImages = useDescriptionImages(
        can.contribute ? target : null,
        issue?.description_images ?? [],
        descriptionBox,
    )
    const [posting, setPosting] = useState(false)
    const options = { preserveScroll: true, preserveState: true, preserveUrl: true, async: true, onError: firstError }
    const attachmentUpload = useAttachmentUpload({
        target,
        issueKey: issue?.key ?? '',
        canEdit: can.contribute,
        dialog,
    })

    const save = <K extends keyof Fields>(field: K, value: Fields[K], payload: unknown = value) => {
        setFields((current) => ({ ...current, [field]: value }))

        if (target) {
            router.patch(IssueController.update(target).url, { [field]: payload as string }, options)
        }
    }

    const saveText = (field: 'title' | 'description') => {
        const value = fields[field].trim()

        if (!issue) {
            return
        }

        if (field === 'title' && value === '') {
            setFields((current) => ({ ...current, title: issue.title }))

            return
        }

        if (value !== (issue[field] ?? '')) {
            save(field, value, value === '' ? null : value)
        }
    }

    const savePoints = () => {
        const points = fields.points.replaceAll(/\D/g, '').slice(0, 2)
        const normalized = points === '' || points === '0' ? '' : String(Number(points))

        if (!issue) {
            setFields((current) => ({ ...current, points: normalized }))

            return
        }

        if (normalized !== (issue.points ? String(issue.points) : '')) {
            save('points', normalized, normalized === '' ? null : Number(normalized))
        } else {
            setFields((current) => ({ ...current, points: normalized }))
        }
    }

    const addLabel = () => {
        const value = label.trim().toLowerCase().replaceAll(',', '')

        setLabel('')

        if (value !== '' && !fields.labels.includes(value)) {
            save('labels', [...fields.labels, value])
        }
    }

    const addSubtask = () => {
        const title = subtask.trim()

        if (title === '') {
            return
        }

        if (!target) {
            draftKey.current += 1
            setDraftSubtasks([...draftSubtasks, { key: draftKey.current, title, done: false }])
            setSubtask('')

            return
        }

        router.post(SubtaskController.store(target).url, { title }, { ...options, onSuccess: () => setSubtask('') })
    }

    const addComment = () => {
        const body = comment.trim()
        const images = commentImages.images.map((image) => image.file)

        if (!target || posting || (body === '' && images.length === 0)) {
            return
        }

        setPosting(true)
        router.post(
            CommentController.store(target).url,
            { body, images },
            {
                ...options,
                onSuccess: () => {
                    setComment('')
                    commentImages.clear()
                },
                onFinish: () => setPosting(false),
            },
        )
    }

    const create = () => {
        router.post(
            IssueController.store(project.id).url,
            {
                ...fields,
                points: fields.points === '' ? null : Number(fields.points),
                due_on: fields.due_on || null,
                subtasks: draftSubtasks.map((item) => item.title),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => dialog.current?.close(),
                onError: firstError,
            },
        )
    }

    const remove = () => {
        if (!issue) {
            return
        }

        router.delete(IssueController.destroy(project.id).url, {
            data: { issues: [issue.id] },
            preserveScroll: true,
            preserveState: true,
            onSuccess: onClose,
        })
    }

    const copy = async () => {
        if (issue && (await navigator.clipboard?.writeText(`${issue.key} ${fields.title}`).then(() => true))) {
            toast(t('Copied key and summary'))
        }
    }

    const toggle = (section: string) => {
        const next = new Set(collapsed)

        if (next.has(section)) {
            next.delete(section)
        } else {
            next.add(section)
        }

        setCollapsed(next)
    }

    const subtasks = issue ? issue.subtasks : draftSubtasks.map((item) => ({ ...item, id: item.key }))
    const done = subtasks.filter((item) => item.done).length
    const sprintOptions = issue ? issue.sprints : sprints
    const epic = epics.find((candidate) => candidate.id === fields.epic_id)
    const person = (id: number | null) => people.find((candidate) => candidate.id === id)

    const feed = issue
        ? [
              ...(activity === 'history'
                  ? []
                  : issue.comments.map((item) => ({ kind: 'comment' as const, key: `c${item.id}`, item }))),
              ...(activity === 'comments'
                  ? []
                  : issue.history.map((item) => ({ kind: 'change' as const, key: `h${item.id}`, item }))),
          ].sort((a, b) => (b.item.created_at ?? '').localeCompare(a.item.created_at ?? ''))
        : []

    return (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={dialog}
            aria-label={t('Work item details')}
            onClose={(event) => event.target === event.currentTarget && onClose()}
            onClick={(event) => event.target === dialog.current && dialog.current.close()}
            className="m-auto h-[min(860px,calc(100dvh-24px))] max-h-none w-[min(1240px,calc(100vw-24px))] max-w-none flex-col overflow-hidden rounded-[10px] border border-link bg-background p-0 text-foreground shadow-[0_20px_60px_rgb(0_0_0/0.35)] backdrop:bg-[rgb(10_12_30/0.55)] open:flex"
            data-test="issue-dialog"
        >
            <div className="flex items-center gap-1.5 px-5 pt-3.5 pb-2">
                <nav
                    aria-label={t('Item path')}
                    className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground"
                >
                    <span>{project.name}</span>
                    <span>/</span>
                    {epic && (
                        <>
                            {onOpenEpic ? (
                                <button
                                    type="button"
                                    onClick={() => onOpenEpic(epic)}
                                    title={t('Open epic')}
                                    className="rounded-[3px] hover:brightness-95"
                                    data-test="issue-open-epic"
                                >
                                    <EpicTag epic={epic} />
                                </button>
                            ) : (
                                <EpicTag epic={epic} />
                            )}
                            <span>/</span>
                        </>
                    )}
                    <TypeIcon type={fields.type} />
                    <b className="font-medium text-foreground">
                        {issue
                            ? issue.key
                            : t('New :type', {
                                  type: t(
                                      issueTypes.find((option) => option.value === fields.type)?.name ?? fields.type,
                                  ),
                              })}
                    </b>
                </nav>
                <span className="flex-1" />
                {issue && (
                    <>
                        <button
                            type="button"
                            onClick={copy}
                            aria-label={t('Copy key and summary')}
                            title={t('Copy key and summary')}
                            className={iconButton}
                        >
                            <svg
                                viewBox="0 0 16 16"
                                aria-hidden="true"
                                className="size-4 fill-none stroke-current stroke-[1.6]"
                            >
                                <path d="M6.5 9.5a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.8.8" />
                                <path d="M9.5 6.5a3 3 0 0 0-4.2 0L3.2 8.6a3 3 0 0 0 4.2 4.2l.8-.8" />
                            </svg>
                        </button>
                        {can.manage && (
                            <Menu
                                label={t('More actions')}
                                iconOnly
                                align="right"
                                test="issue-more"
                                trigger={
                                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-current">
                                        <circle cx="3.5" cy="8" r="1" />
                                        <circle cx="8" cy="8" r="1" />
                                        <circle cx="12.5" cy="8" r="1" />
                                    </svg>
                                }
                            >
                                <button
                                    type="button"
                                    onClick={remove}
                                    className={cn(menuItemClass, 'text-destructive')}
                                    data-test="issue-delete"
                                >
                                    {t('Delete item')}
                                </button>
                            </Menu>
                        )}
                    </>
                )}
                <button
                    ref={closeButton}
                    type="button"
                    aria-label={t('Close')}
                    title={t('Close')}
                    onClick={() => dialog.current?.close()}
                    className={iconButton}
                >
                    ×
                </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(300px,400px)] gap-6 pr-3.5 pb-3 pl-5 max-[820px]:grid-cols-1 max-[820px]:overflow-auto max-[820px]:pr-5">
                <div className="min-h-0 overflow-auto px-1.5 pt-1 pb-6 max-[820px]:overflow-visible">
                    <fieldset disabled={!can.contribute} className="contents [&_[data-edit]:disabled]:hidden">
                        <textarea
                            ref={titleField}
                            rows={1}
                            value={fields.title}
                            onChange={(event) =>
                                setFields({ ...fields, title: event.target.value.replaceAll('\n', '') })
                            }
                            onFocus={() => setTyping('title')}
                            onBlur={() => {
                                setTyping(null)
                                saveText('title')
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault()

                                    if (isNew) {
                                        create()
                                    } else {
                                        event.currentTarget.blur()
                                    }
                                }
                            }}
                            placeholder={t('What needs to be done?')}
                            aria-label={t('Summary')}
                            className="block [field-sizing:content] w-full resize-none rounded-md border border-transparent bg-transparent px-2 py-1.5 text-2xl/tight font-semibold text-foreground hover:bg-column focus:border-link focus:bg-background focus:outline-0"
                            data-test="issue-title"
                        />

                        <Section
                            title={t('Description')}
                            open={!collapsed.has('description')}
                            onToggle={() => toggle('description')}
                            actions={
                                target &&
                                can.contribute && (
                                    <ImagePickerButton
                                        onFiles={descriptionImages.upload}
                                        label={t('Image')}
                                        className={cn(buttonClass, 'h-8')}
                                        test="description-image-input"
                                    />
                                )
                            }
                        >
                            <div
                                ref={setDescriptionBox}
                                className={cn(
                                    'rounded-md',
                                    descriptionImages.dragging &&
                                        'outline-2 outline-offset-2 outline-link outline-dashed',
                                )}
                            >
                                <textarea
                                    value={fields.description}
                                    onChange={(event) => setFields({ ...fields, description: event.target.value })}
                                    onFocus={() => setTyping('description')}
                                    onBlur={() => {
                                        setTyping(null)
                                        saveText('description')
                                    }}
                                    placeholder={t('Add a description…')}
                                    aria-label={t('Description')}
                                    className="block [field-sizing:content] min-h-37.5 w-full resize-y rounded-md border border-transparent bg-transparent px-2.5 py-2 text-[15px]/[1.55] text-foreground hover:bg-column focus:border-link focus:bg-background focus:outline-0"
                                    data-test="issue-description"
                                />
                                <ImageGallery
                                    images={descriptionImages.images}
                                    onRemove={can.contribute ? descriptionImages.remove : undefined}
                                    large
                                    test="description-images"
                                />
                                {descriptionImages.progress !== null && (
                                    <output className="mt-1.5 block text-xs text-muted-foreground">
                                        {t('Uploading… :percent%', { percent: descriptionImages.progress })}
                                    </output>
                                )}
                            </div>
                        </Section>

                        <Section
                            title={t('Subtasks')}
                            open={!collapsed.has('subtasks')}
                            onToggle={() => toggle('subtasks')}
                            extra={
                                subtasks.length > 0 && (
                                    <span className="rounded bg-border px-1.5 text-xs font-semibold text-foreground">
                                        {t(':done/:total done', { done, total: subtasks.length })}
                                    </span>
                                )
                            }
                        >
                            {subtasks.length > 0 && (
                                <>
                                    <div className="mb-2 h-1.5 overflow-hidden rounded-[3px] bg-border">
                                        <i
                                            className="block h-full bg-success"
                                            style={{ width: `${(done / subtasks.length) * 100}%` }}
                                        />
                                    </div>
                                    <ul className="mb-1 rounded-md border border-border">
                                        {subtasks.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-center gap-2.5 border-b border-border py-1 pr-1.5 pl-2.5 text-sm last:border-b-0"
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="check"
                                                    checked={item.done}
                                                    onChange={(event) =>
                                                        target
                                                            ? router.put(
                                                                  SubtaskController.update({
                                                                      ...target,
                                                                      subtask: item.id,
                                                                  }).url,
                                                                  { done: event.target.checked },
                                                                  options,
                                                              )
                                                            : setDraftSubtasks(
                                                                  draftSubtasks.map((draft) =>
                                                                      draft.key === item.id
                                                                          ? { ...draft, done: event.target.checked }
                                                                          : draft,
                                                                  ),
                                                              )
                                                    }
                                                    aria-label={t('Mark “:title” done', { title: item.title })}
                                                />
                                                <span className={cn(item.done && 'text-muted-foreground line-through')}>
                                                    {item.title}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        target
                                                            ? router.delete(
                                                                  SubtaskController.destroy({
                                                                      ...target,
                                                                      subtask: item.id,
                                                                  }).url,
                                                                  options,
                                                              )
                                                            : setDraftSubtasks(
                                                                  draftSubtasks.filter(
                                                                      (draft) => draft.key !== item.id,
                                                                  ),
                                                              )
                                                    }
                                                    aria-label={t('Remove subtask :title', { title: item.title })}
                                                    data-edit
                                                    className="ml-auto size-7.5 shrink-0 rounded text-base text-muted-foreground hover:bg-column hover:text-foreground"
                                                >
                                                    ×
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                            <input
                                value={subtask}
                                onChange={(event) => setSubtask(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault()
                                        addSubtask()
                                    }
                                }}
                                placeholder={t('+ Add subtask')}
                                aria-label={t('Add subtask')}
                                data-edit
                                className={inlineInput}
                                data-test="issue-add-subtask"
                            />
                        </Section>
                    </fieldset>
                    {issue && target && (
                        <Section
                            title={t('Attachments')}
                            open={!collapsed.has('attachments')}
                            onToggle={() => toggle('attachments')}
                            extra={
                                issue.attachments.length > 0 && (
                                    <span className="rounded bg-border px-1.5 text-xs font-semibold text-foreground">
                                        {issue.attachments.length}
                                    </span>
                                )
                            }
                            actions={
                                can.contribute && (
                                    <button
                                        type="button"
                                        onClick={() => picker.current?.click()}
                                        className={cn(buttonClass, 'h-8 px-2.5 text-sm')}
                                        data-test="attachment-add"
                                    >
                                        {t('+ Add')}
                                    </button>
                                )
                            }
                        >
                            <AttachmentsSection
                                target={target}
                                attachments={issue.attachments}
                                canEdit={can.contribute}
                                upload={attachmentUpload.upload}
                                progress={attachmentUpload.progress}
                                picker={picker}
                            />
                        </Section>
                    )}
                    {attachmentUpload.overlay}
                    {issue?.development && (
                        <Section
                            title={t('Development')}
                            open={!collapsed.has('development')}
                            onToggle={() => toggle('development')}
                        >
                            <DevelopmentSection
                                development={issue.development}
                                issueKey={issue.key}
                                title={fields.title}
                            />
                        </Section>
                    )}
                    {issue && (
                        <section className="mt-4.5">
                            <h3 className="m-0 py-1 text-base font-semibold">{t('Activity')}</h3>
                            <div className="mt-2 mb-3 inline-flex gap-0.5 rounded-md border border-border p-0.5">
                                {(
                                    [
                                        ['all', 'All'],
                                        ['comments', 'Comments'],
                                        ['history', 'History'],
                                    ] as const
                                ).map(([value, name]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={activity === value}
                                        onClick={() => setActivity(value)}
                                        className="min-h-7.5 rounded border border-transparent px-3 py-1 text-sm text-foreground hover:bg-column aria-pressed:border-link aria-pressed:bg-link/12 aria-pressed:text-link"
                                    >
                                        {t(name)}
                                    </button>
                                ))}
                            </div>
                            {can.contribute && (
                                <>
                                    <div className="flex items-start gap-2.5">
                                        <PersonAvatar person={me} className="size-7.5 border-0 text-xs" />
                                        <div
                                            ref={setComposer}
                                            className={cn(
                                                'relative flex-1 rounded-lg border border-border px-2.5 py-2 focus-within:border-link',
                                                commentImages.dragging && 'border-dashed border-link bg-link/6',
                                            )}
                                            data-test="issue-comment-box"
                                        >
                                            <textarea
                                                ref={commentField}
                                                rows={1}
                                                value={comment}
                                                onChange={(event) => {
                                                    setComment(event.target.value)
                                                    mentions.track(event.target.value, event.target.selectionStart)
                                                }}
                                                onSelect={(event) =>
                                                    mentions.track(
                                                        event.currentTarget.value,
                                                        event.currentTarget.selectionStart,
                                                    )
                                                }
                                                onBlur={() => mentions.track('', 0)}
                                                onKeyDown={(event) => {
                                                    if (mentions.onKeyDown(event)) {
                                                        return
                                                    }

                                                    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                                                        event.preventDefault()
                                                        addComment()
                                                    }
                                                }}
                                                placeholder={t('Add a comment…')}
                                                aria-label={t('Add a comment')}
                                                className="block [field-sizing:content] min-h-6 w-full resize-none border-0 bg-transparent text-sm text-foreground outline-0"
                                                data-test="issue-comment"
                                            />
                                            <MentionList
                                                matches={mentions.matches}
                                                active={mentions.active}
                                                onPick={mentions.pick}
                                            />
                                            <PendingImages
                                                images={commentImages.images}
                                                onRemove={commentImages.remove}
                                            />
                                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                                {(
                                                    [
                                                        ['Status update…', 'Status update: '],
                                                        ['Thanks…', 'Thanks! '],
                                                        ['Agree…', 'Agree, '],
                                                    ] as const
                                                ).map(([name, text]) => (
                                                    <button
                                                        key={name}
                                                        type="button"
                                                        onClick={() => {
                                                            setComment(comment + t(text))
                                                            commentField.current?.focus()
                                                        }}
                                                        className="min-h-7 rounded border border-border px-2 py-0.5 text-[13px] text-foreground hover:bg-column"
                                                    >
                                                        {t(name)}
                                                    </button>
                                                ))}
                                                <ImagePickerButton
                                                    onFiles={commentImages.add}
                                                    test="comment-image-input"
                                                />
                                                <span className="flex-1" />
                                                {(comment.trim() !== '' || commentImages.images.length > 0) && (
                                                    <button
                                                        type="button"
                                                        onClick={addComment}
                                                        disabled={posting}
                                                        className={cn(
                                                            buttonClass,
                                                            'h-8 border-primary bg-primary px-3 text-sm text-white hover:bg-primary hover:brightness-110',
                                                        )}
                                                        data-test="issue-comment-save"
                                                    >
                                                        {t('Save')}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <p className="mt-1.5 ml-10 text-xs text-muted-foreground">
                                        {fill(t('Tip: press :ctrl + :enter to save a comment'), {
                                            ctrl: (
                                                <kbd className="rounded-[3px] border border-border px-1 text-[11px]">
                                                    Ctrl
                                                </kbd>
                                            ),
                                            enter: (
                                                <kbd className="rounded-[3px] border border-border px-1 text-[11px]">
                                                    Enter
                                                </kbd>
                                            ),
                                        })}
                                    </p>
                                    <p className="mt-0.5 ml-10 text-xs text-muted-foreground">
                                        {t('Type @ to mention someone, or paste and drop images')}
                                    </p>
                                </>
                            )}
                            <ul className="mt-4 grid gap-3.5" data-test="issue-activity">
                                {feed.length === 0 && (
                                    <li className="text-sm text-muted-foreground">
                                        {activity === 'history'
                                            ? t('No changes yet')
                                            : activity === 'comments'
                                              ? t('No comments yet')
                                              : t('No activity yet')}
                                    </li>
                                )}
                                {feed.map((entry) => (
                                    <li key={entry.key} className="flex gap-2.5 text-sm">
                                        <PersonAvatar
                                            person={entry.item.author}
                                            className="size-7.5 border-0 text-xs"
                                        />
                                        {entry.kind === 'comment' ? (
                                            <div>
                                                <div className="text-[13px] text-muted-foreground">
                                                    <b className="font-semibold text-foreground">
                                                        {entry.item.author.id === me.id
                                                            ? t('You')
                                                            : entry.item.author.name}
                                                    </b>
                                                    {entry.item.created_at && ` · ${ago(entry.item.created_at, trans)}`}
                                                </div>
                                                {entry.item.body !== '' && (
                                                    <p className="my-0.5 whitespace-pre-wrap">
                                                        <MentionText
                                                            text={entry.item.body}
                                                            people={people}
                                                            meId={me.id}
                                                        />
                                                    </p>
                                                )}
                                                <ImageGallery images={entry.item.images} test="comment-images" />
                                                {entry.item.can_delete && can.contribute && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            target &&
                                                            router.delete(
                                                                CommentController.destroy({
                                                                    ...target,
                                                                    comment: entry.item.id,
                                                                }).url,
                                                                options,
                                                            )
                                                        }
                                                        className="text-xs text-muted-foreground underline"
                                                    >
                                                        {t('Delete')}
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <div>
                                                <div className="text-[13px] text-muted-foreground">
                                                    {fill(
                                                        entry.item.field === 'attachments'
                                                            ? entry.item.to === null
                                                                ? t(':who removed the attachment :field')
                                                                : t(':who added the attachment :field')
                                                            : entry.item.field === 'description'
                                                              ? t(':who updated the :field')
                                                              : t(':who changed :field'),
                                                        {
                                                            who: (
                                                                <b className="font-semibold text-foreground">
                                                                    {entry.item.author?.id === me.id
                                                                        ? t('You')
                                                                        : (entry.item.author?.name ?? t('Someone'))}
                                                                </b>
                                                            ),
                                                            field: (
                                                                <b className="font-semibold text-foreground">
                                                                    {entry.item.field === 'attachments'
                                                                        ? (entry.item.to ?? entry.item.from)
                                                                        : entry.item.field in fieldNames
                                                                          ? t(fieldNames[entry.item.field])
                                                                          : entry.item.field}
                                                                </b>
                                                            ),
                                                        },
                                                    )}
                                                    {entry.item.created_at && ` · ${ago(entry.item.created_at, trans)}`}
                                                </div>
                                                {entry.item.field !== 'description' &&
                                                    entry.item.field !== 'attachments' && (
                                                        <div className="mt-0.75 flex flex-wrap items-center gap-1.5 text-[13px]">
                                                            <s className="text-muted-foreground">
                                                                {entry.item.from ?? t('None')}
                                                            </s>
                                                            <span aria-hidden="true">→</span>
                                                            <span>{entry.item.to ?? t('None')}</span>
                                                        </div>
                                                    )}
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>

                <div className="min-h-0 overflow-auto px-1.5 pt-1 pb-6 max-[820px]:overflow-visible">
                    <fieldset disabled={!can.contribute} className="contents [&_[data-edit]:disabled]:hidden">
                        <div className="mt-0.5 mb-3.5 flex gap-2">
                            <StatusSelect
                                label={t('Status')}
                                value={fields.column_id}
                                columns={columns}
                                onChange={(column) => save('column_id', column)}
                            />
                        </div>
                        <section className="rounded-lg border border-border px-3.5 pt-2 pb-3">
                            <button
                                type="button"
                                aria-expanded={!collapsed.has('details')}
                                onClick={() => toggle('details')}
                                className="group flex min-h-8 items-center gap-1.5 py-1 text-base font-semibold text-foreground"
                            >
                                <Chevron />
                                {t('Details')}
                            </button>
                            {!collapsed.has('details') && (
                                <dl className="m-0 grid grid-cols-[minmax(100px,40%)_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 pt-1.5 [&_dd]:m-0 [&_dd]:flex [&_dd]:min-h-9 [&_dd]:flex-wrap [&_dd]:items-center [&_dd]:gap-1 [&_dt]:py-2 [&_dt]:text-sm [&_dt]:font-semibold [&_dt]:text-muted-foreground">
                                    <dt>{t('Assignee')}</dt>
                                    <dd>
                                        <span className="flex w-full items-center gap-1.5">
                                            <PersonAvatar
                                                person={person(fields.assignee_id)}
                                                className="size-6 border-0 text-[10px]"
                                            />
                                            <NativeSelect
                                                value={fields.assignee_id ?? ''}
                                                onChange={(event) =>
                                                    save(
                                                        'assignee_id',
                                                        event.target.value ? Number(event.target.value) : null,
                                                    )
                                                }
                                                aria-label={t('Assignee')}
                                                variant="ghost"
                                                className="flex-1"
                                            >
                                                <option value="">{t('Unassigned')}</option>
                                                {people
                                                    .filter(
                                                        (candidate) =>
                                                            candidate.assignable || candidate.id === fields.assignee_id,
                                                    )
                                                    .map((candidate) => (
                                                        <option key={candidate.id} value={candidate.id}>
                                                            {candidate.name}
                                                        </option>
                                                    ))}
                                            </NativeSelect>
                                        </span>
                                    </dd>

                                    <dt>{t('Labels')}</dt>
                                    <dd>
                                        {fields.labels.map((item) => (
                                            <span
                                                key={item}
                                                className="inline-flex min-h-6 items-center gap-0.5 rounded border py-0 pr-0.5 pl-1.5 text-xs"
                                                style={{
                                                    borderColor: `color-mix(in srgb, ${labelColor(item)} 60%, var(--border))`,
                                                }}
                                            >
                                                {item}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        save(
                                                            'labels',
                                                            fields.labels.filter((existing) => existing !== item),
                                                        )
                                                    }
                                                    aria-label={t('Remove label :name', { name: item })}
                                                    data-edit
                                                    className="size-5 rounded-[3px] text-[13px] text-muted-foreground hover:bg-column hover:text-foreground"
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                        <input
                                            value={label}
                                            onChange={(event) => setLabel(event.target.value)}
                                            onKeyDown={(event) => {
                                                if (event.key === 'Enter' || event.key === ',') {
                                                    event.preventDefault()
                                                    addLabel()
                                                }
                                            }}
                                            onBlur={addLabel}
                                            placeholder={fields.labels.length > 0 ? t('+ Add') : t('Add labels')}
                                            aria-label={t('Add label')}
                                            data-edit
                                            className={cn(inlineInput, 'h-7.5 w-auto min-w-20 flex-1')}
                                            data-test="issue-add-label"
                                        />
                                    </dd>

                                    {epics.length > 0 && (
                                        <>
                                            <dt>{t('Epic')}</dt>
                                            <dd>
                                                <div className="flex w-full items-center gap-1.5">
                                                    {epic && <EpicSquare color={epic.color} className="ml-1.5" />}
                                                    <NativeSelect
                                                        value={fields.epic_id ?? ''}
                                                        onChange={(event) =>
                                                            save(
                                                                'epic_id',
                                                                event.target.value ? Number(event.target.value) : null,
                                                            )
                                                        }
                                                        aria-label={t('Epic')}
                                                        variant="ghost"
                                                        className="flex-1"
                                                        data-test="issue-epic"
                                                    >
                                                        <option value="">{t('None')}</option>
                                                        {epics.map((option) => (
                                                            <option key={option.id} value={option.id}>
                                                                {option.name}
                                                            </option>
                                                        ))}
                                                    </NativeSelect>
                                                </div>
                                            </dd>
                                        </>
                                    )}

                                    <dt>{t('Sprint')}</dt>
                                    <dd>
                                        <NativeSelect
                                            value={fields.sprint_id ?? ''}
                                            onChange={(event) =>
                                                save(
                                                    'sprint_id',
                                                    event.target.value ? Number(event.target.value) : null,
                                                )
                                            }
                                            aria-label={t('Sprint')}
                                            variant="ghost"
                                            className="w-full text-link"
                                        >
                                            {sprintOptions.map((sprint) => (
                                                <option key={sprint.id} value={sprint.id}>
                                                    {sprint.name}
                                                    {sprint.status === 'active' ? ` ${t('(active)')}` : ''}
                                                </option>
                                            ))}
                                            <option value="">{t('Backlog')}</option>
                                        </NativeSelect>
                                    </dd>

                                    <dt>{t('Story point estimate')}</dt>
                                    <dd>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={2}
                                            value={fields.points}
                                            onChange={(event) =>
                                                setFields({
                                                    ...fields,
                                                    points: event.target.value.replaceAll(/\D/g, ''),
                                                })
                                            }
                                            onBlur={savePoints}
                                            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                                            placeholder="–"
                                            aria-label={t('Story point estimate')}
                                            className="box-content [field-sizing:content] h-5 min-w-[1ch] rounded-[3px] border border-transparent bg-points px-1.5 text-center text-[13px] font-semibold text-foreground tabular-nums placeholder:text-foreground focus:border-link focus:outline-0"
                                            data-test="issue-points"
                                        />
                                    </dd>

                                    <dt>{t('Priority')}</dt>
                                    <dd>
                                        <span className="flex w-full items-center gap-1.5">
                                            <PriorityIcon priority={fields.priority} />
                                            <NativeSelect
                                                value={fields.priority}
                                                onChange={(event) =>
                                                    save('priority', Number(event.target.value) as Fields['priority'])
                                                }
                                                aria-label={t('Priority')}
                                                data-test="issue-priority"
                                                variant="ghost"
                                                className="flex-1"
                                            >
                                                {priorityOptions.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {t(option.name)}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                        </span>
                                    </dd>

                                    <dt>{t('Work type')}</dt>
                                    <dd>
                                        <span className="flex w-full items-center gap-1.5">
                                            <TypeIcon type={fields.type} />
                                            <NativeSelect
                                                value={fields.type}
                                                onChange={(event) => save('type', event.target.value as IssueType)}
                                                aria-label={t('Work type')}
                                                variant="ghost"
                                                className="flex-1"
                                            >
                                                {issueTypes.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {t(option.name)}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                        </span>
                                    </dd>

                                    <dt>{t('Due date')}</dt>
                                    <dd>
                                        <input
                                            type="date"
                                            value={fields.due_on}
                                            onChange={(event) =>
                                                save('due_on', event.target.value, event.target.value || null)
                                            }
                                            aria-label={t('Due date')}
                                            className={cn(fieldInput, 'cursor-text [color-scheme:inherit]')}
                                        />
                                    </dd>

                                    <dt>{t('Fix versions')}</dt>
                                    <dd>
                                        {issue && target ? (
                                            <FixVersions
                                                releases={issue.releases}
                                                options={issue.release_options}
                                                onChange={(ids) =>
                                                    router.put(
                                                        IssueReleaseController.update(target).url,
                                                        { releases: ids },
                                                        options,
                                                    )
                                                }
                                            />
                                        ) : (
                                            <span className="text-sm text-muted-foreground">{t('None')}</span>
                                        )}
                                    </dd>

                                    <dt>{t('Reporter')}</dt>
                                    <dd>
                                        <span className="flex w-full items-center gap-1.5">
                                            {fields.reporter_id !== null && (
                                                <PersonAvatar
                                                    person={person(fields.reporter_id)}
                                                    className="size-6 border-0 text-[10px]"
                                                />
                                            )}
                                            <NativeSelect
                                                value={fields.reporter_id ?? ''}
                                                onChange={(event) =>
                                                    save(
                                                        'reporter_id',
                                                        event.target.value ? Number(event.target.value) : null,
                                                    )
                                                }
                                                aria-label={t('Reporter')}
                                                variant="ghost"
                                                className="flex-1"
                                            >
                                                <option value="">{t('None')}</option>
                                                {people.map((candidate) => (
                                                    <option key={candidate.id} value={candidate.id}>
                                                        {candidate.name}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                        </span>
                                    </dd>
                                </dl>
                            )}
                        </section>
                    </fieldset>
                    {issue && (
                        <p className="mx-1 my-3 text-[13px] text-muted-foreground">
                            {issue.created_at && t('Created :time', { time: ago(issue.created_at, trans) })}
                            {issue.created_at && issue.updated_at && <br />}
                            {issue.updated_at && t('Updated :time', { time: ago(issue.updated_at, trans) })}
                        </p>
                    )}
                </div>
            </div>

            {isNew && (
                <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
                    <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
                        {t('Cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={create}
                        disabled={fields.title.trim() === ''}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                        )}
                        data-test="issue-create"
                    >
                        {t('Create')}
                    </button>
                </div>
            )}
        </dialog>
    )
}
