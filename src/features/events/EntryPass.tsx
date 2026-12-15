import { Check, Copy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

/** The check-in pass: a QR code plus the same code as text, so it still works when the desk camera can't scan. */
export function EntryPass({ registrationId, size = 168 }: { registrationId: string; size?: number }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(registrationId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can be blocked; the code is still on screen to read out.
    }
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="rounded-lg bg-surface p-3">
        <QRCodeSVG value={`orin:checkin:${registrationId}`} size={size} level="M" aria-label="Check-in QR code" />
      </div>
      <p className="text-[12px] text-muted-foreground">Pass code (type this at the desk if the scan fails)</p>
      <p className="font-mono text-[12px] font-semibold break-all select-all">{registrationId}</p>
      <Button type="button" variant="secondary" size="sm" onClick={() => void copy()}>
        {copied ? <Check /> : <Copy />} {copied ? 'Copied' : 'Copy code'}
      </Button>
    </div>
  )
}
