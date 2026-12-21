import { Form, Head, Link, usePage } from '@inertiajs/react'

import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController'
import AvatarPicker from '@/components/avatar-picker'
import DeleteUser from '@/components/delete-user'
import Field from '@/components/field'
import FieldInput from '@/components/field-input'
import Heading from '@/components/heading'
import NativeSelect from '@/components/native-select'
import SettingsCard from '@/components/settings-card'
import SubmitButton from '@/components/submit-button'
import { useTrans } from '@/lib/i18n'
import { edit } from '@/routes/profile'
import { send } from '@/routes/verification'
import type { Auth } from '@/types'

type Props = {
    mustVerifyEmail: boolean
    status?: string
}

export default function Profile({ mustVerifyEmail, status }: Readonly<Props>) {
    const { auth, locales } = usePage<{ auth: Auth; locales: { value: string; label: string }[] }>().props
    const { t, locale, date } = useTrans()
    const since = date(auth.user.created_at, { month: 'long', year: 'numeric' })

    return (
        <>
            <Head title={t('Profile settings')} />

            <SettingsCard>
                <Heading
                    variant="small"
                    title={t('Profile')}
                    description={t('Your name and email are shown to teammates on items and comments.')}
                />

                <div className="grid gap-3.5">
                    <div>
                        <b className="block text-[15px]">{auth.user.name}</b>
                        <small className="block text-xs text-muted-foreground">{auth.user.email}</small>
                        <small className="block text-xs text-muted-foreground">
                            {t('Member since :date', { date: since })}
                        </small>
                    </div>
                    <AvatarPicker user={auth.user} />
                    <small className="-mt-1.5 block text-xs text-muted-foreground">
                        {t('PNG, JPG, GIF or WebP, up to 5 MB. Teammates see it on items, comments and the board.')}
                    </small>
                </div>

                <Form {...ProfileController.update.form()} options={{ preserveScroll: true }} noValidate>
                    {({ processing, errors, isDirty, reset }) => (
                        <>
                            <div className="grid gap-x-4 sm:grid-cols-2">
                                <Field label={t('Full name')} htmlFor="name" error={errors.name}>
                                    <FieldInput
                                        id="name"
                                        name="name"
                                        defaultValue={auth.user.name}
                                        autoComplete="name"
                                        aria-invalid={Boolean(errors.name)}
                                    />
                                </Field>

                                <Field label={t('Email')} htmlFor="email" error={errors.email}>
                                    <FieldInput
                                        id="email"
                                        type="email"
                                        name="email"
                                        defaultValue={auth.user.email}
                                        autoComplete="username"
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                </Field>

                                <Field label={t('Job title')} htmlFor="job_title" error={errors.job_title}>
                                    <FieldInput
                                        id="job_title"
                                        name="job_title"
                                        maxLength={80}
                                        defaultValue={auth.user.job_title ?? ''}
                                        placeholder={t('e.g. Product designer')}
                                        autoComplete="organization-title"
                                        aria-invalid={Boolean(errors.job_title)}
                                    />
                                </Field>

                                <Field label={t('Team')} htmlFor="team" error={errors.team}>
                                    <FieldInput
                                        id="team"
                                        name="team"
                                        maxLength={80}
                                        defaultValue={auth.user.team ?? ''}
                                        placeholder={t('e.g. Platform')}
                                        autoComplete="off"
                                        aria-invalid={Boolean(errors.team)}
                                    />
                                </Field>
                                <Field label={t('Language')} htmlFor="locale" error={errors.locale}>
                                    <NativeSelect
                                        id="locale"
                                        name="locale"
                                        defaultValue={auth.user.locale ?? locale}
                                        aria-invalid={Boolean(errors.locale)}
                                        data-test="locale-select"
                                    >
                                        {locales.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                                lang={option.value.replace('_', '-')}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                            </div>

                            {mustVerifyEmail && auth.user.email_verified_at === null && (
                                <p className="mb-3.5 text-[13px] text-muted-foreground">
                                    {t('Your email address is unverified.')}{' '}
                                    <Link href={send()} as="button" className="text-link hover:underline">
                                        {t('Resend the verification email.')}
                                    </Link>
                                    {status === 'verification-link-sent' && (
                                        <span className="mt-1 block text-success">
                                            {t('A new verification link has been sent to your email address.')}
                                        </span>
                                    )}
                                </p>
                            )}

                            <div className="mt-1 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => reset()}
                                    disabled={processing || !isDirty}
                                    className="inline-flex h-9.5 items-center rounded-md border border-border bg-background px-3 text-[15px] font-medium text-foreground hover:bg-column disabled:cursor-default disabled:opacity-45"
                                    data-test="reset-profile-button"
                                >
                                    {t('Cancel')}
                                </button>
                                <SubmitButton
                                    processing={processing}
                                    disabled={processing || !isDirty}
                                    data-test="update-profile-button"
                                >
                                    {t('Save changes')}
                                </SubmitButton>
                            </div>
                        </>
                    )}
                </Form>
            </SettingsCard>

            <DeleteUser />
        </>
    )
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Settings',
            href: edit(),
        },
    ],
}
