import { Form, Head } from '@inertiajs/react'

import AuthLinks from '@/components/auth-links'
import AuthStatus from '@/components/auth-status'
import Field from '@/components/field'
import FieldInput from '@/components/field-input'
import PasswordInput from '@/components/password-input'
import SubmitButton from '@/components/submit-button'
import TextLink from '@/components/text-link'
import { register } from '@/routes'
import { store } from '@/routes/login'
import { request } from '@/routes/password'

type Props = {
    status?: string
    canResetPassword: boolean
}

export default function Login({ status, canResetPassword }: Readonly<Props>) {
    return (
        <>
            <Head title="Log in" />

            <AuthStatus message={status} />

            <Form {...store.form()} resetOnSuccess={['password']} noValidate>
                {({ processing, errors }) => (
                    <>
                        <Field label="Email" htmlFor="email" error={errors.email}>
                            <FieldInput
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="username"
                                placeholder="Enter your email"
                                aria-invalid={Boolean(errors.email)}
                            />
                        </Field>

                        <Field label="Password" htmlFor="password" error={errors.password}>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="current-password"
                                placeholder="Enter password"
                                aria-invalid={Boolean(errors.password)}
                            />
                        </Field>

                        <label className="mt-0.5 mb-3.5 flex cursor-pointer items-start gap-2 text-[13px]/[1.35]">
                            <input
                                type="checkbox"
                                name="remember"
                                defaultChecked
                                className="mt-px size-4 shrink-0 accent-primary"
                            />
                            Keep me logged in
                        </label>

                        <SubmitButton processing={processing} className="w-full" data-test="login-button">
                            Log in
                        </SubmitButton>

                        <AuthLinks>
                            {canResetPassword && (
                                <TextLink key="forgot" href={request()}>
                                    Can't log in?
                                </TextLink>
                            )}
                            <TextLink key="register" href={register()}>
                                Create an account
                            </TextLink>
                        </AuthLinks>
                    </>
                )}
            </Form>
        </>
    )
}

Login.layout = {
    title: 'Log in to continue',
}
