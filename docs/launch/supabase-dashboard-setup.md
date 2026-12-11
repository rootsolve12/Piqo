# Supabase dashboard settings (project souvfrnagcarhysvsdlp)

These cannot be set from the code. Do them once in the Supabase dashboard.

## One-time codes
1. **Authentication → Sign In / Providers → Email**: keep **Confirm email** ON. Without it, new accounts get a session immediately and skip the code.
2. **Authentication → Emails → Templates**: edit **Confirm signup** and **Magic Link**. Replace the link with the code, for example:
   `Your Orin code is {{ .Token }}`
   (Keep the link too if you want both. The apps only use the code.)
3. **Authentication → Sign In / Providers → Email**: set **Email OTP length** to 6 and **Email OTP expiration** to 600 to 3600 seconds.
4. **Authentication → Rate Limits**: keep the email send limit low. Supabase's built-in email sender is for testing only and is heavily limited. For real use, set up **SMTP** (Authentication → SMTP Settings) with your own sender.

## Also from the launch checklist
- Leaked-password protection ON, a stronger minimum password length, and CAPTCHA on sign-up (Authentication → Attack Protection).
- Site URL set to the real web address, and the redirect URLs allow-list including `/onboarding` and `/sign-in`.
- Google sign-in needs a Google client ID and secret (Authentication → Providers → Google).
