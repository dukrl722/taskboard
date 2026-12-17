import { Form, Head } from '@inertiajs/react'

import AuthLinks from '@/components/auth-links'
import AuthStatus from '@/components/auth-status'
import Field from '@/components/field'
import FieldInput from '@/components/field-input'
import SubmitButton from '@/components/submit-button'
import TextLink from '@/components/text-link'
import { login } from '@/routes'
import { email } from '@/routes/password'

export default function ForgotPassword({ status }: Readonly<{ status?: string }>) {
    return (
        <>
            <Head title="Can't log in?" />

            <AuthStatus message={status} />

            <Form {...email.form()} noValidate>
                {({ processing, errors }) => (
                    <>
                        <Field label="Email" htmlFor="email" error={errors.email}>
                            <FieldInput
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                placeholder="Enter your email"
                                aria-invalid={Boolean(errors.email)}
                            />
                        </Field>

                        <SubmitButton
                            processing={processing}
                            className="w-full"
                            data-test="email-password-reset-link-button"
                        >
                            Send recovery link
                        </SubmitButton>

                        <AuthLinks>
                            <TextLink key="login" href={login()}>
                                Return to log in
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
