import { Head, Link, router, useForm } from '@inertiajs/react'
import type { LucideIcon } from 'lucide-react'
import { ChevronDown, ArrowLeft, Bookmark, Bug, CircleCheck, Clock, Lock, LockOpen, User, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { CodeHostOption } from '@/components/code-host/code-host-logo'
import CodeHostLogo from '@/components/code-host/code-host-logo'
import InputError from '@/components/input-error'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index, store } from '@/routes/projects'

type Option = {
    value: string
    label: string
    description: string
}

type Props = {
    users: { id: number; name: string }[]
    currentUserId: number
    managements: Option[]
    accesses: Option[]
    templates: Option[]
    codeHosts: CodeHostOption[]
}

const accessIcons: Record<string, LucideIcon> = { open: LockOpen, limited: Clock, private: Lock }

const suggestKey = (name: string): string => {
    const words = name
        .toUpperCase()
        .replaceAll(/[^A-Z0-9 ]/g, '')
        .split(/\s+/)
        .filter(Boolean)

    return (words.length > 1 ? words.map((word) => word[0]).join('') : (words[0] ?? '').slice(0, 4)).slice(0, 6)
}

const inputClass =
    'h-10 w-full rounded-sm border border-border bg-background px-2.5 text-sm font-normal text-foreground focus:border-transparent focus:outline-2 focus:-outline-offset-1 focus:outline-link aria-invalid:border-destructive'

function Required() {
    return <span className="text-destructive"> *</span>
}

function SelectField({
    id,
    label,
    icon: Icon,
    hint,
    children,
    ...props
}: Readonly<{
    id: string
    label: ReactNode
    icon: LucideIcon
    hint?: string
    children: ReactNode
    value: string
    onChange: (value: string) => void
}>) {
    return (
        <div className="mb-5.5 grid gap-1.5 text-xs font-semibold text-muted-foreground">
            <label htmlFor={id}>{label}</label>
            <span className="relative flex h-10 items-center gap-2 rounded-sm border border-border bg-background px-2.5 text-foreground focus-within:border-transparent focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-link hover:bg-column">
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <select
                    id={id}
                    value={props.value}
                    onChange={(event) => props.onChange(event.target.value)}
                    className="h-full min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent pr-6 text-sm font-medium outline-0 [&>option]:bg-card [&>option]:font-normal"
                >
                    {children}
                </select>
                <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
                />
            </span>
            {hint && <small className="font-normal">{hint}</small>}
        </div>
    )
}

export default function CreateProject({
    users,
    currentUserId,
    managements,
    accesses,
    templates,
    codeHosts,
}: Readonly<Props>) {
    const { t } = useTrans()
    const form = useForm({
        name: '',
        key: '',
        management: managements[0].value,
        access: accesses[0].value,
        template: templates[0].value,
        lead_id: String(currentUserId),
        code_host: '',
        repository: '',
    })
    const [keyEdited, setKeyEdited] = useState(false)
    const { data, setData, errors, processing } = form
    const projectKey = data.key || 'KEY'
    const management = managements.find((option) => option.value === data.management)
    const access = accesses.find((option) => option.value === data.access)
    const error = errors.name ?? errors.key
    const configured = codeHosts.filter((codeHost) => codeHost.configured)
    const codeHost = configured.find((option) => option.value === data.code_host)

    useEffect(() => {
        const leave = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                router.visit(index())
            }
        }

        globalThis.addEventListener('keydown', leave)

        return () => globalThis.removeEventListener('keydown', leave)
    }, [])

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        form.post(store.url())
    }

    const [beforeKey, afterKey] = t('Prefix for work item keys, like :key').split(':key')

    return (
        <div className="fixed inset-0 grid grid-cols-2 bg-background max-[860px]:grid-cols-1">
            <Head title={t('Create project')} />

            <div className="flex min-h-0 flex-col bg-header">
                <Link
                    href={index()}
                    className="mx-9 mt-7 inline-flex items-center gap-1.5 self-start rounded-sm p-1 text-sm font-medium hover:underline max-[860px]:mx-5 max-[860px]:mt-4.5"
                >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    {t('Back to projects')}
                </Link>

                <form
                    id="project-form"
                    onSubmit={submit}
                    noValidate
                    className="mx-auto w-full max-w-132 flex-1 overflow-auto px-6 pt-10 pb-6"
                >
                    <h1 className="mb-2.5 text-[28px]/[1.2] font-semibold">{t('Name your project')}</h1>
                    <p className="mb-6.5 text-sm text-muted-foreground">
                        {t('Required fields are marked with an asterisk')} <span className="text-destructive">*</span>
                    </p>

                    <div className="mb-5.5 grid gap-1.5 text-xs font-semibold text-muted-foreground">
                        <label htmlFor="name">
                            {t('Name')}
                            <Required />
                        </label>
                        <input
                            id="name"
                            value={data.name}
                            onChange={(event) => {
                                setData((current) => ({
                                    ...current,
                                    name: event.target.value,
                                    key: keyEdited ? current.key : suggestKey(event.target.value),
                                }))
                                form.clearErrors('name')
                            }}
                            placeholder={t('Try a team name, project goal, milestone…')}
                            autoComplete="off"
                            aria-invalid={Boolean(errors.name)}
                            className={inputClass}
                        />
                    </div>

                    <SelectField
                        id="management"
                        label={
                            <>
                                {t('How your project is managed')}
                                <Required />
                            </>
                        }
                        icon={Users}
                        hint={management?.description}
                        value={data.management}
                        onChange={(value) => setData('management', value)}
                    >
                        {managements.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        id="access"
                        label={
                            <>
                                {t('Access')}
                                <Required />
                            </>
                        }
                        icon={accessIcons[data.access] ?? LockOpen}
                        hint={access?.description}
                        value={data.access}
                        onChange={(value) => setData('access', value)}
                    >
                        {accesses.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        id="lead_id"
                        label={t('Project lead')}
                        icon={User}
                        value={data.lead_id}
                        onChange={(value) => setData('lead_id', value)}
                    >
                        {users.map((user) => (
                            <option key={user.id} value={user.id}>
                                {user.name}
                            </option>
                        ))}
                    </SelectField>

                    <div className="mb-5.5 grid gap-1.5 text-xs font-semibold text-muted-foreground">
                        <label htmlFor="key">
                            {t('Key')}
                            <Required />
                        </label>
                        <input
                            id="key"
                            value={data.key}
                            maxLength={6}
                            onChange={(event) => {
                                setKeyEdited(true)
                                setData('key', event.target.value.toUpperCase().replaceAll(/[^A-Z0-9]/g, ''))
                                form.clearErrors('key')
                            }}
                            autoComplete="off"
                            aria-invalid={Boolean(errors.key)}
                            aria-describedby="project-error"
                            className={cn(inputClass, 'w-45 uppercase')}
                        />
                        <small className="font-normal">
                            {beforeKey}
                            <b>{projectKey}-1</b>
                            {afterKey}
                        </small>
                    </div>

                    {error && (
                        <p id="project-error" role="alert" className="-mt-2.5 mb-4 text-[13px] text-destructive">
                            {error}
                        </p>
                    )}

                    <p className="mt-1.5 mb-2.5 text-sm font-semibold text-muted-foreground">{t('Template')}</p>
                    <fieldset className="grid gap-2.5">
                        <legend className="sr-only">{t('Template')}</legend>
                        {templates.map((template) => (
                            <label
                                key={template.value}
                                data-test={`template-${template.value}`}
                                className="flex cursor-pointer items-center gap-4.5 rounded-md border border-border bg-card px-4.5 py-4 has-checked:border-link has-checked:shadow-[0_0_0_1px_var(--link)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link"
                            >
                                <input
                                    type="radio"
                                    name="template"
                                    value={template.value}
                                    checked={data.template === template.value}
                                    onChange={() => setData('template', template.value)}
                                    className="sr-only"
                                />
                                <TemplateThumbnail scrum={template.value === 'scrum'} />
                                <span>
                                    <b className="mb-1 block text-sm">{template.label}</b>
                                    <small className="block text-xs/[1.4] text-muted-foreground">
                                        {template.description}
                                    </small>
                                </span>
                            </label>
                        ))}
                    </fieldset>

                    {configured.length > 0 && (
                        <>
                            <p className="mt-6.5 mb-1 text-sm font-semibold text-muted-foreground">{t('Code host')}</p>
                            <p className="mb-2.5 text-xs text-muted-foreground">
                                {t('Optional. Follow branches and pull requests of this project on its board.')}
                            </p>
                            <fieldset className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2">
                                <legend className="sr-only">{t('Code host')}</legend>
                                {[{ value: '', label: t('None'), server: '' }, ...configured].map((option) => (
                                    <label
                                        key={option.value || 'none'}
                                        data-test={`code-host-${option.value || 'none'}`}
                                        className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 text-sm font-medium has-checked:border-link has-checked:shadow-[0_0_0_1px_var(--link)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link"
                                    >
                                        <input
                                            type="radio"
                                            name="code_host"
                                            value={option.value}
                                            checked={data.code_host === option.value}
                                            onChange={() => {
                                                setData('code_host', option.value)
                                                form.clearErrors('code_host', 'repository')
                                            }}
                                            className="sr-only"
                                        />
                                        {option.value !== '' && 'configured' in option && (
                                            <CodeHostLogo codeHost={option.value} className="size-6 rounded-md" />
                                        )}
                                        {option.label}
                                    </label>
                                ))}
                            </fieldset>
                            <InputError message={errors.code_host} className="mt-2" />

                            {codeHost && (
                                <div className="mt-4 grid gap-1.5 text-xs font-semibold text-muted-foreground">
                                    <label htmlFor="repository">
                                        {codeHost.value === 'gitlab' ? t('Project') : t('Repository')}
                                        <span className="font-normal"> {t('(optional)')}</span>
                                    </label>
                                    <input
                                        id="repository"
                                        value={data.repository}
                                        onChange={(event) => {
                                            setData('repository', event.target.value)
                                            form.clearErrors('repository')
                                        }}
                                        placeholder={
                                            codeHost.value === 'gitlab'
                                                ? t('group/subgroup/project or its URL')
                                                : t('owner/repository or its URL')
                                        }
                                        autoComplete="off"
                                        aria-invalid={Boolean(errors.repository)}
                                        className={inputClass}
                                        data-test="repository-input"
                                    />
                                    <small className="font-normal">
                                        {t(
                                            'On :server. You’ll authorize :host next. Leave it empty to pick from your repositories after connecting.',
                                            { server: codeHost.server, host: codeHost.label },
                                        )}
                                    </small>
                                    <InputError message={errors.repository} />
                                </div>
                            )}
                        </>
                    )}
                </form>

                <div className="flex items-center gap-2 border-t border-border px-9 py-4 text-sm max-[860px]:px-5 max-[860px]:py-3.5">
                    <span className="text-muted-foreground">{t('Step 1 of 1')}</span>
                    <span className="flex-1" />
                    <Link
                        href={index()}
                        className="inline-flex h-9.5 items-center rounded-md border border-border bg-background px-3 text-[15px] font-medium hover:bg-column"
                    >
                        {t('Cancel')}
                    </Link>
                    <button
                        type="submit"
                        form="project-form"
                        disabled={processing}
                        className="inline-flex h-9.5 items-center rounded-md border border-primary bg-primary px-3 text-[15px] font-medium text-white hover:brightness-110 disabled:opacity-45"
                        data-test="create-project-submit"
                    >
                        {t('Create project')}
                    </button>
                </div>
            </div>

            <ProjectPreview
                name={data.name}
                projectKey={projectKey}
                management={management?.label ?? ''}
                scrum={data.template === 'scrum'}
            />
        </div>
    )
}

function TemplateThumbnail({ scrum }: Readonly<{ scrum: boolean }>) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid h-16.5 w-24 shrink-0 gap-1 rounded-sm bg-column p-1.5',
                scrum ? 'grid-cols-1 gap-0.75' : 'grid-cols-3',
            )}
        >
            {['first', 'second', 'third'].map((slot) => (
                <i
                    key={slot}
                    className={cn(
                        'rounded-xs',
                        scrum
                            ? 'bg-border'
                            : 'bg-background bg-[linear-gradient(var(--border)_0_0),linear-gradient(var(--border)_0_0)] bg-[length:100%_10px] bg-[position:0_4px,0_18px] bg-no-repeat',
                    )}
                />
            ))}
        </span>
    )
}

const previewColumns: { title: string; number: number; icon: LucideIcon; color: string }[] = [
    { title: 'TO DO', number: 2, icon: Bookmark, color: '#63ba3c' },
    { title: 'IN PROGRESS', number: 3, icon: Bug, color: '#e5493a' },
    { title: 'DONE', number: 4, icon: CircleCheck, color: '#4c9aff' },
]

function ProjectPreview({
    name,
    projectKey,
    management,
    scrum,
}: Readonly<{ name: string; projectKey: string; management: string; scrum: boolean }>) {
    const { t } = useTrans()

    return (
        <div
            aria-hidden="true"
            className="relative overflow-hidden bg-[color-mix(in_srgb,var(--primary)_14%,#fff)] max-[860px]:hidden dark:bg-[color-mix(in_srgb,var(--primary)_30%,#0b1222)]"
        >
            <svg
                viewBox="0 0 600 900"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full fill-none stroke-link stroke-7 opacity-85 [&>path:nth-child(2)]:stroke-primary [&>path:nth-child(2)]:opacity-60 [&>path:nth-child(4)]:stroke-primary [&>path:nth-child(4)]:opacity-60"
            >
                <path d="M0 160C200 150 330 90 430 0" />
                <path d="M0 210C120 215 190 240 260 290" />
                <path d="M0 720C120 790 230 810 300 790" />
                <path d="M440 0 600 90" />
                <path d="M300 900c20-60 50-90 70-100" />
            </svg>
            <div className="absolute top-[11%] right-[-6%] bottom-[11%] left-[16%] flex flex-col overflow-hidden rounded-l-lg bg-header pt-6 pb-5 pl-4.5 shadow-[0_20px_50px_rgb(0_0_0/0.25)]">
                <div className="text-sm text-muted-foreground">{t(':management project /', { management })}</div>
                <div className="mt-1.5 mb-3.5 truncate pr-7.5 text-[17px] font-bold">
                    {name.trim() || t('My project')}
                </div>
                <div className="flex gap-5 border-b border-border text-sm whitespace-nowrap text-muted-foreground">
                    <span className="pb-2">{t('List')}</span>
                    <span className="pb-2 text-link shadow-[inset_0_-2px_var(--link)]">{t('Board')}</span>
                    <span className="pb-2">{scrum ? t('Backlog') : t('Timeline')}</span>
                    <span className="pb-2">{t('Calendar')}</span>
                    <span className="pb-2">{t('More')}</span>
                </div>
                <span className="my-3 size-6.5 rounded-full bg-border" />
                <div className="grid min-h-0 flex-1 grid-cols-[repeat(3,minmax(170px,1fr))] gap-4">
                    {previewColumns.map(({ title, number, icon: Icon, color }) => (
                        <div key={title} className="rounded-md bg-column px-3 py-4 text-xs">
                            <b className="mb-4 block text-muted-foreground">{t(title)}</b>
                            <div className="rounded-sm bg-card px-3 py-3.5 shadow-[0_1px_1px_rgb(0_0_0/0.15)]">
                                <i className="mt-1.5 mb-6.5 block h-1.5 w-[70%] rounded-sm bg-border" />
                                <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                                    <Icon className="size-4" style={{ color }} />
                                    {projectKey}-{number}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
