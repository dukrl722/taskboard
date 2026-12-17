import { Form, Head, setLayoutProps } from '@inertiajs/react'
import { useState } from 'react'

import Field from '@/components/field'
import PasswordInput from '@/components/password-input'
import PasswordRules from '@/components/password-rules'
import SubmitButton from '@/components/submit-button'
import { update } from '@/routes/password'

type Props = {
    token: string
    email: string
    passwordRules: string
}

export default function ResetPassword({ token, email, passwordRules }: Readonly<Props>) {
    const [password, setPassword] = useState('')

    setLayoutProps({ title: 'Choose a new password', description: `For ${email}` })

    return (
        <>
            <Head title="Choose a new password" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                noValidate
            >
                {({ processing, errors }) => (
                    <>
                        <Field label="New password" htmlFor="password" error={errors.password ?? errors.email}>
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

                        <Field
                            label="Confirm password"
                            htmlFor="password_confirmation"
                            error={errors.password_confirmation}
                        >
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder="Repeat the password"
                                aria-invalid={Boolean(errors.password_confirmation)}
                            />
                        </Field>

                        <SubmitButton processing={processing} className="w-full" data-test="reset-password-button">
                            Update password
                        </SubmitButton>
                    </>
                )}
            </Form>
        </>
    )
}
