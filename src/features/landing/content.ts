// Every claim here describes something Orin does today. Anything not yet known is a marked placeholder.

export const NAV_LINKS = [
  { href: '#benefits', label: 'Benefits' },
  { href: '#how', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
] as const

export const TAGLINE =
  'Every event, every round and every result in one place, so no team ever has to chase a spreadsheet again.'

export const PROBLEM = {
  heading: 'Events run on forms, chat groups and spreadsheets',
  before:
    'Registrations arrive in one form, files in a chat group, scores in a spreadsheet and certificates in a design tool. Nobody sees the whole event, and every handover is a place to lose something.',
  after:
    'Orin keeps the event page, the rounds, the entries, the scores and the certificates in one place, with the right people seeing the right things.',
}

export type Benefit = { icon: 'register' | 'rounds' | 'judging' | 'checkin' | 'certificates'; title: string; body: string; detail: string }

export const BENEFITS: Benefit[] = [
  {
    icon: 'register',
    title: 'Registration without the back and forth',
    body: 'Students join alone or as a team with a join code. Organizers approve, waitlist or decline from one list.',
    detail: 'Solo or team, with a waitlist',
  },
  {
    icon: 'rounds',
    title: 'Every round with its own deadline',
    body: 'Set rounds for entries, files or quizzes. Students always see what is due next, and announcements reach everyone registered.',
    detail: 'Entries, file uploads and quiz rounds',
  },
  {
    icon: 'judging',
    title: 'Judging that stays fair',
    body: 'Judges see entries without names and score against criteria. A judge who knows an entrant can declare a conflict and step aside.',
    detail: 'Entries shown without names',
  },
  {
    icon: 'checkin',
    title: 'Check in at the door',
    body: 'Each approved student gets a QR pass. Organizers scan it on a phone and see who has arrived.',
    detail: 'QR passes and a scanner',
  },
  {
    icon: 'certificates',
    title: 'Certificates anyone can verify',
    body: 'Each certificate carries a code that anyone can check on a public page. If one was issued in error, it is revoked and the page says so.',
    detail: 'A public check for every certificate',
  },
]

export const STEPS = [
  {
    title: 'Your college sets up',
    body: 'A college admin joins Orin, approves organizers and approves each event before it goes public.',
  },
  {
    title: 'Students take part',
    body: 'Students find the event, register, submit to each round and follow their own progress.',
  },
  {
    title: 'Results and certificates',
    body: 'Judges score, organizers publish results, and certificates land on each student’s profile.',
  },
]

export const PROOF = [
  {
    title: 'Rules live in the database',
    body: 'Who can register, judge, score and issue certificates is enforced by the database itself, not only by the screens.',
  },
  {
    title: 'Sign up needs an emailed code',
    body: 'New accounts confirm their email with a one time code before they can sign in.',
  },
  {
    title: 'Your data is yours',
    body: 'Students can download everything Orin holds about them, or delete their account, from Settings.',
  },
]

export const PLACEHOLDER_PROOF = '{{testimonial}}'
export const PLACEHOLDER_PERSON = '{{person name}}, {{role}}, {{college}}'

export const FAQ = [
  {
    q: 'Who is Orin for?',
    a: 'Colleges and universities that host events such as hackathons, workshops, fests and competitions, and the students who take part in them.',
  },
  {
    q: 'How does a college start using Orin?',
    a: 'A college admin asks to represent the college. Once approved, the admin approves organizers and their events, and can see reports across the whole college.',
  },
  {
    q: 'What does it cost?',
    a: 'Orin does not take payments, so there is nothing to pay inside the app. Plans and prices have not been published: {{price}}.',
  },
  {
    q: 'Who can see a student’s entry?',
    a: 'The student’s team, the organizers of that event and the judges assigned to it. Judges see entries without names.',
  },
  {
    q: 'How can someone check a certificate is real?',
    a: 'Every certificate has a verification code. Entering it on Orin’s public verify page shows who it was issued to and by whom, and shows clearly if it has been revoked.',
  },
  {
    q: 'Is there an Android app?',
    a: 'Yes, a native Android app is built, with events, registration, rounds, check in and judging. It is not on the Play Store yet.',
  },
  {
    q: 'What data does Orin collect?',
    a: 'Only what its features need, such as your name, email, college and what you submit. Orin uses no advertising or analytics trackers and does not sell personal data. You must be 16 or older to sign up.',
  },
  {
    q: 'Can I delete my account?',
    a: 'Yes, at any time from Settings. You can also download your data first.',
  },
]
