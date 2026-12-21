type TrophyIconProps = {
  className?: string
}

export function TrophyIcon({ className }: TrophyIconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M4 1h8v2h2.5v1.5A3.5 3.5 0 0 1 11.6 8 4 4 0 0 1 9 10.2V12h2.5v2h-7v-2H7v-1.8A4 4 0 0 1 4.4 8 3.5 3.5 0 0 1 1.5 4.5V3H4V1Zm0 3.5H3a2 2 0 0 0 1.2 1.8A6 6 0 0 1 4 4.5Zm8 0a6 6 0 0 1-.2 1.8A2 2 0 0 0 13 4.5h-1Z"
      />
    </svg>
  )
}
