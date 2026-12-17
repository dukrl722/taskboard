import type { SVGAttributes } from 'react'

export default function AppLogoIcon(props: Readonly<SVGAttributes<SVGElement>>) {
    return (
        <svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
            <rect width="30" height="30" rx="7" className="fill-primary" />
            <rect x="6" y="6" width="4.67" height="18" rx="1" fill="#fff" />
            <rect x="12.67" y="6" width="4.67" height="11.7" rx="1" fill="#fff" />
            <rect x="19.33" y="6" width="4.67" height="7.2" rx="1" fill="#fff" />
        </svg>
    )
}
