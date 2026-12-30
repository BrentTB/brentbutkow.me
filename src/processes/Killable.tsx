import { ReactNode } from 'react'
import { ProcessName, useIsAlive } from './processes'

/** Shows its children until the terminal kills the process they are. */
export function Killable({ process, children }: { process: ProcessName; children: ReactNode }) {
  return useIsAlive(process) ? <>{children}</> : null
}
