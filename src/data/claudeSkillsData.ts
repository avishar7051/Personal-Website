export interface YouTubeChannelRequirement {
  id: 'history' | 'personal' | 'gaming';
  label: string;
  channelName: string;
  handle: string;
  url: string;
  description: string;
}

export const REQUIRED_YOUTUBE_CHANNELS: YouTubeChannelRequirement[] = [
  {
    id: 'history',
    label: 'History Channel',
    channelName: 'Echoes of Empire',
    handle: '@echoesofempire-avi',
    url: 'https://www.youtube.com/@echoesofempire-avi',
    description: 'Deep-dive historical documentaries, narrative pacing, and long-form archival storytelling.',
  },
  {
    id: 'personal',
    label: 'Personal Channel',
    channelName: 'Avinash Pandit',
    handle: '@imavinashpandit',
    url: 'https://www.youtube.com/@imavinashpandit',
    description: 'Behind-the-scenes creative workflows, builds from Jammu, tutorials, and personal journals.',
  },
  {
    id: 'gaming',
    label: 'Gaming Channel',
    channelName: 'Invincible Avinash',
    handle: '@InvincibleAvinash',
    url: 'https://www.youtube.com/@InvincibleAvinash',
    description: 'High-tempo gaming runs, tactical clutches, short highlights, and unscripted challenges.',
  },
];

export interface ClaudeSkillItem {
  id: string;
  num: string;
  slug: string;
  fileName: string;
  title: string;
  category: string;
  summary: string;
  requirements: string[];
  recommendedEnv: 'project' | 'global';
  markdownContent: string;
}

export const CLAUDE_SKILLS_VAULT: ClaudeSkillItem[] = [
  {
    id: 'skill-01',
    num: '01',
    slug: 'documentary-story-architect',
    fileName: 'SKILL.md',
    title: 'Documentary Story Architect',
    category: 'SCRIPT & STRUCTURE',
    summary:
      'Turns raw historical notes or topic outlines into beat-by-beat narrative arcs with cold opens, act turns, and voiceover cadence.',
    requirements: ['Claude Code or Claude Desktop', 'Topic outline, notes, or research brief'],
    recommendedEnv: 'project',
    markdownContent: `---
name: documentary-story-architect
description: Structure long-form video scripts and historical documentaries into paced narrative acts with strong hooks and voiceover rhythm.
---

# Documentary Story Architect

Use this skill whenever transforming raw research, timeline events, or topic ideas into a production-ready video script.

## Workflow
1. Identify the core tension or unanswered question in the opening 15 seconds.
2. Break the narrative into 4-6 clear visual chapters with distinct emotional shifts.
3. Write concise voiceover lines paired with visual cue markers (\`[B-ROLL]\`, \`[MAP]\`, \`[ARCHIVE]\`).
4. Close each chapter with an open loop leading cleanly into the next sequence.
`,
  },
  {
    id: 'skill-02',
    num: '02',
    slug: 'hook-retention-rewriter',
    fileName: 'SKILL.md',
    title: 'Hook & Retention Rewriter',
    category: 'PACING & OPENERS',
    summary:
      'Audits the first 45 seconds of any draft script and generates high-retention opening variations engineered to stop early drop-off.',
    requirements: ['Claude Code or Claude Desktop', 'Draft video script or rough intro'],
    recommendedEnv: 'global',
    markdownContent: `---
name: hook-retention-rewriter
description: Rewrite video introductions and pacing transitions to reduce early viewer drop-off without clickbait exaggeration.
---

# Hook & Retention Rewriter

## Checklist
- Replace slow throat-clearing intros with immediate stakes in sentence one.
- Deliver a clear payoff promise within the first 25 seconds.
- Flag flat exposition blocks exceeding 20 seconds and insert pattern interrupts.
`,
  },
  {
    id: 'skill-03',
    num: '03',
    slug: 'timeline-rough-cut-planner',
    fileName: 'SKILL.md',
    title: 'Timeline Rough-Cut Planner',
    category: 'NLE WORKFLOW',
    summary:
      'Converts transcripts, timestamps, and shot notes into structured A-roll / B-roll assembly checklists for Premiere Pro or DaVinci Resolve.',
    requirements: ['Claude Code or Claude Desktop', 'SRT transcript or timestamped camera log'],
    recommendedEnv: 'project',
    markdownContent: `---
name: timeline-rough-cut-planner
description: Organize transcripts and raw footage logs into timestamped A-roll, B-roll, and music-cue edit maps.
---

# Timeline Rough-Cut Planner

## Output Format
Produce a clean timeline table containing:
- Timecode / Transcript range
- Track assignment (V1 A-Roll, V2 B-Roll, V3 Motion Graphic)
- Audio bed / SFX cue note
`,
  },
  {
    id: 'skill-04',
    num: '04',
    slug: 'short-form-clip-extractor',
    fileName: 'SKILL.md',
    title: 'Short-Form Clip Extractor',
    category: 'REELS & SHORTS',
    summary:
      'Scans long-form scripts or transcripts to isolate standalone 30-55 second vertical clips complete with on-screen caption pacing.',
    requirements: ['Claude Code or Claude Desktop', 'Full video transcript (.txt or .srt)'],
    recommendedEnv: 'global',
    markdownContent: `---
name: short-form-clip-extractor
description: Extract high-impact standalone 30-55s Reels/Shorts moments from long-form transcripts with caption timing.
---

# Short-Form Clip Extractor

## Rules
1. Every extracted clip must make complete sense with zero prior context.
2. Trim pauses, filler transitions, and redundant setup lines.
3. Suggest 3-5 word punchy on-screen hook text for frame one.
`,
  },
  {
    id: 'skill-05',
    num: '05',
    slug: 'cinematic-broll-prompt-director',
    fileName: 'SKILL.md',
    title: 'Cinematic B-Roll & Visual Director',
    category: 'VISUAL DIRECTION',
    summary:
      'Translates voiceover paragraphs into cohesive camera framing cues, historical reference searches, and lighting-consistent scene prompts.',
    requirements: ['Claude Code or Claude Desktop', 'Voiceover script with scene breaks'],
    recommendedEnv: 'project',
    markdownContent: `---
name: cinematic-broll-prompt-director
description: Generate cohesive B-roll shot lists, archival search keywords, and consistent lighting/lens direction from voiceover text.
---

# Cinematic B-Roll & Visual Director

Pair every voiceover beat with:
- Shot size (Wide, Medium, Macro Insert)
- Camera movement (Slow push-in, Static tripod, Subtle handheld)
- Color and lighting mood so all clips belong to one film.
`,
  },
  {
    id: 'skill-06',
    num: '06',
    slug: 'sound-design-sfx-cue-sheet',
    fileName: 'SKILL.md',
    title: 'Sound Design & SFX Cue Sheet',
    category: 'AUDIO LAYERING',
    summary:
      'Maps ambient beds, risers, impact hits, silence drops, and music ducking zones across an edit so visuals feel weighty and deliberate.',
    requirements: ['Claude Code or Claude Desktop', 'Edited cut notes or beat outline'],
    recommendedEnv: 'project',
    markdownContent: `---
name: sound-design-sfx-cue-sheet
description: Build layered audio, ambience, foley, and music transition cue sheets to elevate edit pacing.
---

# Sound Design & SFX Cue Sheet

## Principles
- Use silence intentionally right before major reveals.
- Separate ambience bed, micro-foley, and impact accents into distinct cues.
- Mark exact moments for music stems to enter, swell, or cut cleanly.
`,
  },
  {
    id: 'skill-07',
    num: '07',
    slug: 'ffmpeg-media-automation-helper',
    fileName: 'SKILL.md',
    title: 'FFmpeg Batch & Silence Trimmer',
    category: 'CLI AUTOMATION',
    summary:
      'Generates safe, readable FFmpeg commands for batch transcoding, loudness normalization (-14 LUFS), proxy creation, and frame extraction.',
    requirements: ['Claude Code (Terminal)', 'FFmpeg installed locally in PATH'],
    recommendedEnv: 'global',
    markdownContent: `---
name: ffmpeg-media-automation-helper
description: Construct non-destructive FFmpeg CLI commands for batch proxies, audio loudness normalization, and clean exports.
---

# FFmpeg Batch & Silence Trimmer

## Safety Rules
- Never overwrite original source files in place; always output to a dedicated \`exports/\` or \`proxies/\` folder.
- Default YouTube loudness target: \`-14 LUFS\`, true peak \`-1.0 dBTP\`.
- Always print the exact dry-run command before running batch loops.
`,
  },
  {
    id: 'skill-08',
    num: '08',
    slug: 'subtitle-srt-timing-polisher',
    fileName: 'SKILL.md',
    title: 'Subtitle & SRT Cadence Polisher',
    category: 'CAPTIONS & SRT',
    summary:
      'Cleans raw auto-generated SRT captions, fixes line breaks for fast readability, repairs proper nouns, and balances reading speed.',
    requirements: ['Claude Code or Claude Desktop', 'Input .srt or .vtt subtitle file'],
    recommendedEnv: 'global',
    markdownContent: `---
name: subtitle-srt-timing-polisher
description: Clean and re-wrap .srt/.vtt subtitle files for high-readability screen phrasing while keeping timestamps valid.
---

# Subtitle & SRT Cadence Polisher

## Formatting Standard
- Preserve exact SRT index numbers and \`HH:MM:SS,mmm --> HH:MM:SS,mmm\` timestamps unless asked to merge cues.
- Max 2 lines per cue, ~38 characters per line, split at natural spoken clauses.
`,
  },
  {
    id: 'skill-09',
    num: '09',
    slug: 'youtube-packaging-title-thumb-lab',
    fileName: 'SKILL.md',
    title: 'Title & Thumbnail Packaging Lab',
    category: 'YOUTUBE PACKAGING',
    summary:
      'Pairs curiosity-gap YouTube titles with concise 2-4 word thumbnail text concepts and visual focal hierarchies before final render.',
    requirements: ['Claude Code or Claude Desktop', 'Finished video topic & target audience note'],
    recommendedEnv: 'global',
    markdownContent: `---
name: youtube-packaging-title-thumb-lab
description: Develop cohesive YouTube title and thumbnail concept pairs built around clarity, contrast, and curiosity gap.
---

# Title & Thumbnail Packaging Lab

## Pairing Method
- Never repeat the exact video title inside the thumbnail text.
- Keep thumbnail copy to 2-4 high-contrast words max.
- Ensure title + thumbnail together communicate one clear curiosity hook in under 2 seconds.
`,
  },
];
