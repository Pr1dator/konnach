import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@/App'
import { LanguageProvider } from '@/lib/i18n'
import { MotionProvider } from '@/lib/motion'
import { SessionProvider } from '@/lib/session'
import { ThemeProvider } from '@/lib/theme'
import '@/styles.css'

const container = document.getElementById('root')
if (!container) throw new Error('Root element #root not found')

createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <MotionProvider>
        <LanguageProvider>
          <SessionProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </SessionProvider>
        </LanguageProvider>
      </MotionProvider>
    </ThemeProvider>
  </StrictMode>,
)
