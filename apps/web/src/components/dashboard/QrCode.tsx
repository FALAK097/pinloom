import qrcode from 'qrcode-generator'

export function QrCode({
  value,
  size = 168,
  label = 'QR code',
  className,
}: {
  value: string
  size?: number
  label?: string
  className?: string
}) {
  let path = ''
  let count = 0
  try {
    const qr = qrcode(0, 'M')
    qr.addData(value)
    qr.make()
    count = qr.getModuleCount()
    const parts: string[] = []
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) parts.push(`M${col} ${row}h1v1h-1z`)
      }
    }
    path = parts.join('')
  } catch {
    return null
  }
  if (!path) return null
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${count} ${count}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={count} height={count} fill="#FFFFFF" />
      <path d={path} fill="#141312" />
    </svg>
  )
}
