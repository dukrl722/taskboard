import { Form, Head } from '@inertiajs/react'

import AuthLinks from '@/components/auth-links'
import AuthStatus from '@/components/auth-status'
import Field from '@/components/field'
import FieldInput from '@/components/field-input'
import SubmitButton from '@/components/submit-button'
import TextLink from '@/components/text-link'
import { useTrans } from '@/lib/i18n'
import { login } from '@/routes'
import { email } from '@/routes/password'

export default function ForgotPassword({ status }: Readonly<{ status?: string }>) {
    const { t } = useTrans()

    return (
        <>
            <Head title={t("Can't log in?")} />

            <AuthStatus message={status} />

            <Form {...email.form()} noValidate>
                {({ processing, errors }) => (
                    <>
                        <Field label={t('Email')} htmlFor="email" error={errors.email}>
                            <FieldInput
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                placeholder={t('Enter your email')}
                                aria-invalid={Boolean(errors.email)}
                            />
                        </Field>

                        <SubmitButton
                            processing={processing}
                            className="w-full"
                            data-test="email-password-reset-link-button"
                        >
                            {t('Send recovery link')}
                        </SubmitButton>

                        <AuthLinks>
                            <TextLink key="login" href={login()}>
                                {t('Return to log in')}
                            </TextLink>
                        </AuthLinks>
                    </>
                )}
            </Form>
        </>
    )
}

ForgotPassword.layout = {
    title: "Can't log in?",
    description: "Enter the email of your account and we'll send you a recovery link.",
}
