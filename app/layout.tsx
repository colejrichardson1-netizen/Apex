import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Apex Onboard | Talent Development',description:'Daniel Rodriguez’s onboarding program workspace. Fictional demonstration with configurable Hugging Face inference.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
