export type Integration = {
  name: string
  icon: string
  category: string
  blurb: string
  direct: boolean
}

export const integrations: Array<Integration> = [
  {
    name: 'Email',
    icon: '/integrations/email.svg',
    category: 'Inbox',
    blurb: 'Get one tidy summary of every new note round in your studio inbox.',
    direct: true,
  },
  {
    name: 'Slack',
    icon: '/integrations/slack.svg',
    category: 'Team chat',
    blurb: 'Post each round to the channel your team already watches.',
    direct: true,
  },
  {
    name: 'Google Chat',
    icon: '/integrations/google-chat.svg',
    category: 'Team chat',
    blurb: 'Drop new client notes into the Google Chat space you use.',
    direct: true,
  },
  {
    name: 'Gmail',
    icon: '/integrations/gmail.svg',
    category: 'Email',
    blurb: 'Send round summaries from your own Gmail inbox.',
    direct: false,
  },
  {
    name: 'Linear',
    icon: '/integrations/linear.svg',
    category: 'Issues',
    blurb: 'Turn each new feedback round into a Linear issue.',
    direct: false,
  },
  {
    name: 'GitHub',
    icon: '/integrations/github.svg',
    category: 'Issues',
    blurb: 'Open issues in your repo with the client notes and page details.',
    direct: false,
  },
  {
    name: 'Jira',
    icon: '/integrations/jira.svg',
    category: 'Tickets',
    blurb: 'File tickets in the right project without copy and paste.',
    direct: false,
  },
  {
    name: 'Notion',
    icon: '/integrations/notion.svg',
    category: 'Database',
    blurb: 'Add every new round to a Notion database you can plan from.',
    direct: false,
  },
]
