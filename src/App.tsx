import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { Router } from './routes/Router'
import styles from './App.module.scss'
import { Navbar } from './components/navbar/Navbar'
import { Footer } from './components/footer/Footer'
import { AchievementToast } from './components/AchievementToast/AchievementToast'
import { CheatHud } from './components/CheatHud/CheatHud'
import { PageCheats } from './cheats/effects/PageCheats'
import { LoadShedding } from './loadShedding/LoadShedding'
import { Killable } from './processes/Killable'
import { ProcessName } from './processes/processes'
import { WindowLink } from './windowLink/WindowLink'
import { DevConsole } from './devConsole/DevConsole'
import { ExplodedOverlay } from './explodedView/ExplodedOverlay'
import { MazeOverlay } from './maze/MazeOverlay'
import { TillSlip } from './tillSlip/TillSlip'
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

// Rough versions to try before any of them is built properly. Never part of a build.
const Demos = import.meta.env.DEV
  ? lazy(() => import('./demos/Demos').then((module) => ({ default: module.Demos })))
  : null

const enableVercelAnalytics = import.meta.env.VITE_ENABLE_VERCEL_ANALYTICS === 'true'
const enableVercelSpeedInsights = import.meta.env.VITE_ENABLE_VERCEL_SPEED_INSIGHTS === 'true'

const FunBackground = () => {
  const { isFunMode } = useFunMode()
  return isFunMode ? (
    <Killable process={ProcessName.glyphField}>
      <Suspense fallback={null}>
        <GlyphField />
      </Suspense>
    </Killable>
  ) : null
}

export function AppShell() {
  return (
    <FunModeProvider>
      <FunBackground />
      <div className={styles.shell}>
        <Killable process={ProcessName.navbar}>
          <Navbar />
        </Killable>
        <Router />
      </div>
      <Killable process={ProcessName.footer}>
        <Footer />
      </Killable>
      <AchievementToast />
      <CheatHud />
      <PageCheats />
      <Screensaver />
      <LoadShedding />
      <MazeOverlay />
      <ExplodedOverlay />
      <TillSlip />
      <WindowLink />
      <DevConsole />
      {Demos && (
        <Suspense fallback={null}>
          <Demos />
        </Suspense>
      )}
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
