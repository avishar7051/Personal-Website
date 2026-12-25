import {
  REQUIRED_YOUTUBE_CHANNELS,
  type ClaudeSkillItem,
} from '../data/claudeSkillsData.ts';

export type ChannelCheckStatus = 'idle' | 'checking' | 'subscribed' | 'not_subscribed' | 'error';

export interface ChannelVerificationState {
  id: 'history' | 'personal' | 'gaming';
  label: string;
  channelName: string;
  handle: string;
  url: string;
  status: ChannelCheckStatus;
  resolvedChannelId: string | null;
}

export interface SubscriptionSummary {
  allSubscribed: boolean;
  subscribedCount: number;
  totalCount: number;
  missingChannelNames: string[];
}

export type TerminalInstallMode = 'project' | 'global' | 'desktop';

export interface TerminalLine {
  id: string;
  kind: 'comment' | 'command' | 'output' | 'success';
  text: string;
}

export function normalizeYoutubeHandle(handle: string): string {
  return handle.trim().replace(/^@+/, '').toLowerCase();
}

export function createInitialChannelStates(): ChannelVerificationState[] {
  return REQUIRED_YOUTUBE_CHANNELS.map((ch) => ({
    id: ch.id,
    label: ch.label,
    channelName: ch.channelName,
    handle: ch.handle,
    url: ch.url,
    status: 'idle',
    resolvedChannelId: null,
  }));
}

export function evaluateSubscriptionMap(
  states: Pick<ChannelVerificationState, 'id' | 'channelName' | 'status'>[]
): SubscriptionSummary {
  const totalCount = REQUIRED_YOUTUBE_CHANNELS.length;
  if (!states.length) {
    return {
      allSubscribed: false,
      subscribedCount: 0,
      totalCount,
      missingChannelNames: REQUIRED_YOUTUBE_CHANNELS.map((c) => c.channelName),
    };
  }

  const missingChannelNames: string[] = [];
  let subscribedCount = 0;

  for (const required of REQUIRED_YOUTUBE_CHANNELS) {
    const match = states.find((s) => s.id === required.id);
    if (match?.status === 'subscribed') {
      subscribedCount += 1;
    } else {
      missingChannelNames.push(required.channelName);
    }
  }

  return {
    allSubscribed: subscribedCount === totalCount && missingChannelNames.length === 0,
    subscribedCount,
    totalCount,
    missingChannelNames,
  };
}

export function buildSkillDownloadPayload(
  skill: ClaudeSkillItem,
  isUnlocked: boolean
): { allowed: boolean; filename: string; content: string } {
  if (!isUnlocked) {
    return {
      allowed: false,
      filename: '',
      content: '',
    };
  }
  return {
    allowed: true,
    filename: `${skill.slug}-SKILL.md`,
    content: skill.markdownContent,
  };
}

export function buildTerminalLines(
  skill: ClaudeSkillItem,
  mode: TerminalInstallMode
): TerminalLine[] {
  const folder = skill.slug;

  if (mode === 'global') {
    return [
      { id: 'c1', kind: 'comment', text: `# Install ${skill.title} globally for all Claude Code workspaces` },
      { id: 'cmd1', kind: 'command', text: `mkdir -p ~/.claude/skills/${folder}` },
      {
        id: 'cmd2',
        kind: 'command',
        text: `mv ~/Downloads/${folder}-SKILL.md ~/.claude/skills/${folder}/SKILL.md`,
      },
      { id: 'cmd3', kind: 'command', text: `ls -lh ~/.claude/skills/${folder}/SKILL.md` },
      {
        id: 'out1',
        kind: 'output',
        text: `-rw-r--r--  1 user  staff  SKILL.md  (${skill.category})`,
      },
      {
        id: 'ok1',
        kind: 'success',
        text: `✓ Skill "${folder}" loaded globally — run /skills inside Claude Code to verify`,
      },
    ];
  }

  if (mode === 'desktop') {
    return [
      { id: 'c1', kind: 'comment', text: `# Package ${skill.title} for Claude Desktop app` },
      { id: 'cmd1', kind: 'command', text: `mkdir -p /tmp/${folder}` },
      {
        id: 'cmd2',
        kind: 'command',
        text: `cp ~/Downloads/${folder}-SKILL.md /tmp/${folder}/SKILL.md`,
      },
      { id: 'cmd3', kind: 'command', text: `cd /tmp && zip -r ${folder}.zip ${folder}/` },
      { id: 'out1', kind: 'output', text: `  adding: ${folder}/SKILL.md (ready for import)` },
      {
        id: 'ok1',
        kind: 'success',
        text: `✓ Open Claude Desktop -> Settings -> Capabilities -> Upload Skill (${folder}.zip)`,
      },
    ];
  }

  return [
    { id: 'c1', kind: 'comment', text: `# Install ${skill.title} inside your current project repo` },
    { id: 'cmd1', kind: 'command', text: `mkdir -p .claude/skills/${folder}` },
    {
      id: 'cmd2',
      kind: 'command',
      text: `mv ~/Downloads/${folder}-SKILL.md .claude/skills/${folder}/SKILL.md`,
    },
    { id: 'cmd3', kind: 'command', text: `head -n 4 .claude/skills/${folder}/SKILL.md` },
    { id: 'out1', kind: 'output', text: `name: ${folder} | SKILL.md frontmatter detected` },
    {
      id: 'ok1',
      kind: 'success',
      text: `✓ Ready in Claude Code — ask Claude to use "${skill.title}" anytime`,
    },
  ];
}
