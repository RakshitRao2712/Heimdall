"use client"

import type React from "react"
import "./shiny-button.css"

interface ShinyButtonProps {
  children: React.ReactNode
  href?: string
  onClick?: () => void
  className?: string
}

export function ShinyButton({ children, href, onClick, className = "" }: ShinyButtonProps) {
  if (href) return <a className={`shiny-cta ${className}`} href={href}><span>{children}</span></a>

  return (
    <>


      <button type="button" className={`shiny-cta ${className}`} onClick={onClick}>
        <span>{children}</span>
      </button>
    </>
  )
}
