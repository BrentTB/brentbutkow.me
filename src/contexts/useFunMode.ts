import { createContext, useContext, Dispatch, SetStateAction } from 'react'

export type FunModeContextType = {
  isFunMode: boolean
  setIsFunMode: Dispatch<SetStateAction<boolean>>
}

export const FunModeContext = createContext<FunModeContextType | undefined>(undefined)

export function useFunMode() {
  const context = useContext(FunModeContext)
  if (context === undefined) {
    throw new Error('useFunMode must be used within a FunModeProvider')
  }
  return context
}
