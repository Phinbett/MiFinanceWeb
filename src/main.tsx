import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { QueryProvider } from '@/app/providers/QueryProvider'
import { AuthProvider } from '@/app/auth/AuthContext'
import { AppRouter } from '@/routes/AppRouter'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <AuthProvider>
        <AppRouter />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#191A19',
              borderRadius: '10px',
              border: '1px solid rgba(25,26,25,0.1)',
              fontSize: '14px',
              boxShadow: '0 4px 16px rgba(25,26,25,0.12)',
            },
            success: {
              iconTheme: { primary: '#1E5128', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#DC3545', secondary: '#fff' },
            },
          }}
        />
      </AuthProvider>
    </QueryProvider>
  </StrictMode>,
)
