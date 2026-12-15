import { supabase } from '@/lib/supabase'
import type { Submission } from '@/lib/database.types'

export type SubmittedFile = Submission['files'][number]

export const MAX_SUBMISSION_FILE_BYTES = 25 * 1024 * 1024

/** Upload one file for a round. Stored in the private submissions bucket under the registration, as the mobile app does. */
export async function uploadSubmissionFile(registrationId: string, roundId: string, file: File): Promise<SubmittedFile> {
  if (file.size > MAX_SUBMISSION_FILE_BYTES) throw new Error('That file is over 25 MB.')
  const safe = file.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100) || 'file'
  const path = `${registrationId}/${roundId}/${Date.now()}-${safe}`
  const { error } = await supabase.storage.from('submissions').upload(path, file, { contentType: file.type || 'application/octet-stream' })
  if (error) throw error
  return { name: file.name, path, bucket: 'submissions', size: file.size }
}

/** Open an attached file in a new tab. Files from the project studio live in another bucket, so respect the file's own. */
export async function openSubmittedFile(file: SubmittedFile) {
  const { data, error } = await supabase.storage.from(file.bucket ?? 'project-files').createSignedUrl(file.path, 120)
  if (error) throw error
  window.open(data.signedUrl, '_blank', 'noopener')
}
