import { Toaster } from 'sonner';

export default function App({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
            <Toaster richColors position="top-right" />
        </>
    );
}
