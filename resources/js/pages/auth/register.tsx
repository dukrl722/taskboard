import { Form, Head } from '@inertiajs/react'
import { useState } from 'react'

import AuthLinks from '@/components/auth-links'
import Field from '@/components/field'
import FieldInput from '@/components/field-input'
import InputError from '@/components/input-error'
import PasswordInput from '@/components/password-input'
import PasswordRules from '@/components/password-rules'
import SubmitButton from '@/components/submit-button'
import TextLink from '@/components/text-link'
import { login } from '@/routes'
import { store } from '@/routes/register'

type Props = {
    passwordRules: string
}

export default function Register({ passwordRules }: Readonly<Props>) {
    const [password, setPassword] = useState('')

    return (
        <>
            <Head title="Sign up" />

            <Form {...store.form()} resetOnSuccess={['password']} disableWhileProcessing noValidate>
                {({ processing, errors }) => (
                    <>
                        <Field label="Full name" htmlFor="name" error={errors.name}>
                            <FieldInput
                                id="name"
                                name="name"
                                autoComplete="name"
                                placeholder="Enter your full name"
                                aria-invalid={Boolean(errors.name)}
                            />
                        </Field>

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

                        <Field label="Password" htmlFor="password" error={errors.password}>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                placeholder="Create a password"
                                passwordrules={passwordRules}
                                onChange={(event) => setPassword(event.target.value)}
                                aria-invalid={Boolean(errors.password)}
                            />
                        </Field>
                        <PasswordRules rules={passwordRules} value={password} />

                        <label className="mt-0.5 mb-3.5 flex cursor-pointer items-start gap-2 text-[13px]/[1.35]">
                            <input
                                type="checkbox"
                                name="terms"
                                value="1"
                                className="mt-px size-4 shrink-0 accent-primary"
                                aria-invalid={Boolean(errors.terms)}
                                data-test="register-terms"
                            />
                            I agree to the Terms of Service and Privacy Policy
                        </label>
                        <InputError message={errors.terms} className="-mt-2 mb-3" />

                        <SubmitButton processing={processing} className="w-full" data-test="register-user-button">
                            Sign up
                        </SubmitButton>

                        <AuthLinks>
                            <TextLink key="login" href={login()}>
                                Already have an account? Log in
                            </TextLink>
                        </AuthLinks>
                    </>
                )}
            </Form>
        </>
    )
}

Register.layout = {
    title: 'Sign up to continue',
}
