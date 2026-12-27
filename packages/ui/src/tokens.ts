export const DESIGN_TOKENS = {
  colors: {
    bg: '#FAF8F5',             // Warm ivory surface
    bgElevated: '#FFFFFF',     // Clean card background
    bgSubtle: '#F3EFEA',       // Subtle section fill
    text: '#1A1816',           // Deep dark ink
    textMuted: '#5C5650',      // Accessible secondary text (4.5:1+ contrast)
    copper: '#C25E34',         // Restrained copper accent
    copperHover: '#A84C25',
    border: '#E5DFD7',         // Warm border line
    focusRing: '#C25E34',      // Distinct 3px focus outline
    status: {
      critical: '#991B1B',
      criticalBg: '#FEE2E2',
      high: '#9A3412',
      highBg: '#FFEDD5',
      medium: '#92400E',
      mediumBg: '#FEF3C7',
      low: '#1E40AF',
      lowBg: '#DBEAFE',
      success: '#166534',
      successBg: '#DCFCE7'
    }
  },
  typography: {
    fontDisplay: '"Source Serif 4", Georgia, serif',
    fontBody: '"Source Sans 3", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontMono: '"JetBrains Mono", "Courier New", monospace'
  },
  breakpoints: {
    mobile: '360px',
    tablet: '768px',
    desktop: '1440px'
  }
};
