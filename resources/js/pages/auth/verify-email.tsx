import { Form, Head } from '@inertiajs/react'

import AuthLinks from '@/components/auth-links'
import AuthStatus from '@/components/auth-status'
import SubmitButton from '@/components/submit-button'
import TextLink from '@/components/text-link'
import { useTrans } from '@/lib/i18n'
import { logout } from '@/routes'
import { send } from '@/routes/verification'

export default function VerifyEmail({ status }: Readonly<{ status?: string }>) {
    const { t } = useTrans()

    return (
        <>
            <Head title={t('Check your inbox')} />

            {status === 'verification-link-sent' && (
                <AuthStatus
                    message={t(
                        'A new verification link has been sent to the email address you provided during registration.',
                    )}
                />
            )}

            <Form {...send.form()}>
                {({ processing }) => (
                    <>
                        <SubmitButton processing={processing} className="w-full">
                            {t('Resend verification email')}
                        </SubmitButton>

                        <AuthLinks>
                            <TextLink key="logout" href={logout()} as="button">
                                {t('Log out')}
                            </TextLink>
                        </AuthLinks>
                    </>
                )}
            </Form>
        </>
    )
}

VerifyEmail.layout = {
    title: 'Check your inbox',
    description: 'Verify your email address by clicking on the link we just emailed to you.',
}
