/** Edge-only refraction keeps workspace text and controls undistorted. */
export function WorkspaceLiquidGlass() {
  return <svg className="workspace-glass-filters" aria-hidden="true" focusable="false">
    <defs><filter id="workspace-liquid-refraction" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="8" result="noise" />
      <feGaussianBlur in="noise" stdDeviation="2" result="smoothNoise" />
      <feDisplacementMap in="SourceGraphic" in2="smoothNoise" scale="24" xChannelSelector="R" yChannelSelector="G" />
    </filter></defs>
  </svg>;
}
