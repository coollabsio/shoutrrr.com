export const API_BASE_URL = 'https://app.shoutrrr.com/api/v1';

/** Sidebar / reference order. Every tag in the spec must appear here. */
export const TAG_ORDER = [
  'Posts',
  'PostActions',
  'AccountSets',
  'ConnectedAccounts',
  'Media',
  'Calendar',
  'PostingSchedule',
  'Shares',
  'Analytics',
  'CommentThreads',
  'Comments',
  'Conversations',
  'Webhooks',
  'WebhookDeliveries',
];

/** Human-facing metadata per tag. `slug` is the /docs/api/<slug> route. */
export const TAG_META = {
  Posts: { slug: 'posts', title: 'Posts', description: 'Create, read, update, and delete posts and their per-platform targets.' },
  PostActions: { slug: 'post-actions', title: 'Post actions', description: 'Schedule, queue, publish, and retry posts.' },
  AccountSets: { slug: 'account-sets', title: 'Account sets', description: 'Group connected accounts so a post can target them in one shot.' },
  ConnectedAccounts: { slug: 'connected-accounts', title: 'Connected accounts', description: 'List the social accounts connected to your workspace.' },
  Media: { slug: 'media', title: 'Media', description: 'Upload and remove images and videos used in posts.' },
  Calendar: { slug: 'calendar', title: 'Calendar', description: 'Fetch posts for a given month.' },
  PostingSchedule: { slug: 'posting-schedule', title: 'Posting schedule', description: 'Read the recurring posting-slot schedule.' },
  Shares: { slug: 'shares', title: 'Shares', description: 'Create and revoke shareable preview links for a post.' },
  Analytics: { slug: 'analytics', title: 'Analytics', description: 'Read workspace, account, and post performance, and the best times to post.' },
  CommentThreads: { slug: 'comment-threads', title: 'Comment threads', description: 'List, read, and archive the comments people leave on your posts.' },
  Comments: { slug: 'comments', title: 'Comments', description: 'Reply to, like, and delete comments.' },
  Conversations: { slug: 'conversations', title: 'Direct messages', description: 'List conversations, read their messages, and send direct messages.' },
  Webhooks: { slug: 'webhooks', title: 'Webhooks', description: 'Get a signed request when a post finishes, a comment or message arrives, or an account needs attention.' },
  WebhookDeliveries: { slug: 'webhook-deliveries', title: 'Webhook deliveries', description: 'Read the delivery log of a webhook and resend deliveries.' },
};
