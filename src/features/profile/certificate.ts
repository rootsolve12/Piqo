import type { CertificateKind } from '@/lib/database.types'

export const CERT_KIND_LABEL: Record<CertificateKind, string> = {
  winner: 'Certificate of achievement',
  merit: 'Certificate of merit',
  participation: 'Certificate of participation',
}
