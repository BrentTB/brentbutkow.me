import { ReactNode, useState, useEffect, useRef } from 'react'
import { FunModeContext } from './useFunMode'
import { recordToggle } from '../achievements/visitor-achievements'
import { disableFunMode, enableFunMode, isFunModeEnabled } from '../modes/fun-mode'

type FunModeProviderProps = {
  children: ReactNode
}

export function FunModeProvider({ children }: FunModeProviderProps) {
  const [isFunMode, setIsFunMode] = useState(() => isFunModeEnabled())
  const firstMode = useRef(isFunMode)

  useEffect(() => {
    if (isFunMode) {
      enableFunMode()
    } else {
      disableFunMode()
    }
    // Every change after mount is a flip; StrictMode's double effect run is not.
    if (isFunMode !== firstMode.current) {
      firstMode.current = isFunMode
      recordToggle()
    }
  }, [isFunMode])

  return (
    <FunModeContext.Provider value={{ isFunMode, setIsFunMode }}>
      {children}
    </FunModeContext.Provider>
  )
}
