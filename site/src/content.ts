import { FOUNDING } from './config';

export const FEATURES = [
  {
    title: 'Bulk clipping',
    body: 'Drop in a campaign’s source videos at once, mark clip after clip on the timeline, and render the whole batch in one click. Renders run in the background while you keep cutting.',
    status: 'live',
  },
  {
    title: '9:16 reframing that keeps the action',
    body: 'Crop to vertical and slide the frame to where the action is, or fit the whole shot over a blurred background. Square for feed posts.',
    status: 'live',
  },
  {
    title: 'Frame-accurate trimming',
    body: 'A zoomable timeline with drag handles and pro shortcuts (Space, I and O, frame steps) so a clip takes seconds, not minutes.',
    status: 'live',
  },
  {
    title: 'Campaign tracker',
    body: 'Tag every clip to the campaign it is for, log where it was posted, and see views, payouts and views-times-CPM per campaign in one place.',
    status: 'live',
  },
  {
    title: 'Agency workspaces',
    body: 'Invite your clippers by email and share source videos, clips and campaigns. Admins manage the team; members just clip.',
    status: 'live',
  },
  {
    title: 'Credits that never expire',
    body: 'Pay per clip you export, not per minute you upload. Unused credits roll over forever, and you cancel in one click.',
    status: 'building',
  },
] as const;

export const STEPS = [
  { title: 'Add the campaign source', body: 'Upload the long video from the campaign brief. Gen Studio prepares it for fast scrubbing.' },
  { title: 'Cut and reframe in bulk', body: 'Mark the moments, pick 9:16 or 1:1, and queue every clip at once.' },
  { title: 'Post and track', body: 'Download finished clips, post them, and log each one against its campaign to see what it earns.' },
];

export const FAQ = [
  {
    q: 'Who is Gen Studio for?',
    a: 'Clippers who earn per view from clipping campaigns, and agencies that run teams of clippers. It is built for volume: many clips from each source video, every week.',
  },
  {
    q: 'Is it available now?',
    a: 'Gen Studio is in private beta. Bulk clipping, 9:16 reframing, the campaign tracker and team workspaces work today; credit-based billing is being built with the first users. Join the waitlist to get access.',
  },
  {
    q: 'How will pricing work?',
    a: `You pay per exported clip, with credits that never expire. Founding members lock in $${FOUNDING.price} a month for ${FOUNDING.clipsPerMonth} clips for as long as they stay subscribed. You will not be charged for joining the waitlist.`,
  },
  {
    q: 'Does it connect to Whop or Content Rewards?',
    a: 'Not directly yet. You can tag clips to a campaign and record views and earnings in Gen Studio. Tell us on the waitlist form which platforms you clip for, and we will prioritise integrations from that.',
  },
  {
    q: 'Can I paste a YouTube link instead of uploading?',
    a: 'Not at launch. You upload the source video you have the rights to clip, as most campaign briefs provide. Link import is something we will only add once we are confident it follows each platform’s rules.',
  },
  {
    q: 'Who owns the clips I make?',
    a: 'You keep whatever rights you have in your uploads and clips. Gen Studio only processes them to provide the service. See the Terms and Conditions for details.',
  },
];
