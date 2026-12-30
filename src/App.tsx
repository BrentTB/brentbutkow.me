import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { Router } from './routes/Router'
import styles from './App.module.scss'
import { Navbar } from './components/navbar/Navbar'
import { Footer } from './components/footer/Footer'
import { AchievementToast } from './components/AchievementToast/AchievementToast'
import { CheatHud } from './components/CheatHud/CheatHud'
import { PageCheats } from './cheats/effects/PageCheats'
import { DevConsole } from './devConsole/DevConsole'
import { Screensaver } from './screensaver/Screensaver'
import { BrowserRouter } from 'react-router-dom'
import { FunModeProvider } from './contexts/FunModeProvider'
import { useFunMode } from './contexts/useFunMode'
import { lazy, Suspense } from 'react'

// Canvas background is Fun-mode-only — code-split it out of the initial bundle.
const GlyphField = lazy(() =>
  import('./components/effects/GlyphField/GlyphField').then((module) => ({
    default: module.GlyphField,
  }))
)

const enableVercelAnalytics = import.meta.env.VITE_ENABLE_VERCEL_ANALYTICS === 'true'
const enableVercelSpeedInsights = import.meta.env.VITE_ENABLE_VERCEL_SPEED_INSIGHTS === 'true'

const FunBackground = () => {
  const { isFunMode } = useFunMode()
  return isFunMode ? (
    <Suspense fallback={null}>
      <GlyphField />
    </Suspense>
  ) : null
}

export function AppShell() {
  return (
    <FunModeProvider>
      <FunBackground />
      <div className={styles.shell}>
        <Navbar />
        <Router />
      </div>
      <Footer />
      <AchievementToast />
      <CheatHud />
      <PageCheats />
      <Screensaver />
      <DevConsole />
      {enableVercelAnalytics && <Analytics />}
      {enableVercelSpeedInsights && <SpeedInsights />}
    </FunModeProvider>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
