-- Judges mark entries, so they must be able to open the files attached to those entries (and the AI checker
-- reads them as the judge). Organizers and the owner could already; accepted judges could not.
create policy storage_submissions_read_judges on storage.objects for select to authenticated
  using (
    bucket_id = 'submissions'
    and public.is_event_judge(public.registration_event_id(public.try_uuid((storage.foldername(name))[1])))
  );
