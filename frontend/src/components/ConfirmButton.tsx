import { useState } from 'react'

interface ConfirmButtonProps {
  label: string
  confirmLabel: string
  ariaLabel: string
  disabled?: boolean
  onConfirm: () => void
}

export function ConfirmButton({ label, confirmLabel, ariaLabel, disabled, onConfirm }: ConfirmButtonProps) {
  const [isArmed, setIsArmed] = useState(false)

  return (
    <button
      type="button"
      className={`btn ${isArmed ? 'btn-danger' : 'btn-secondary'}`}
      aria-label={isArmed ? `${confirmLabel}: ${ariaLabel}` : ariaLabel}
      disabled={disabled}
      onBlur={() => setIsArmed(false)}
      onClick={() => {
        if (isArmed) {
          onConfirm()
        }
        setIsArmed(!isArmed)
      }}
    >
      {isArmed ? confirmLabel : label}
    </button>
  )
}
