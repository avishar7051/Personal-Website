import { useEffect, useMemo, useRef, useState, type FC } from 'react';
import { type User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  RefreshCw,
  RotateCcw,
  Terminal,
  Unlock,
  Youtube,
} from 'lucide-react';
import {
  CLAUDE_SKILLS_VAULT,
  REQUIRED_YOUTUBE_CHANNELS,
  type ClaudeSkillItem,
} from '../data/claudeSkillsData.ts';
import {
  buildSkillDownloadPayload,
  buildTerminalLines,
  createInitialChannelStates,
  evaluateSubscriptionMap,
  type ChannelVerificationState,
  type TerminalInstallMode,
} from '../utils/skillsGateLogic.ts';
import {
  clearYoutubeAccessToken,
  googleSignInForYoutube,
  initYoutubeAuth,
  logoutYoutubeAuth,
  verifyAllChannelSubscriptions,
  YoutubeAuthError,
} from '../utils/youtubeAuth.ts';
import { ArrowIcon } from './BrandMark.tsx';

export const DigitalLabSkillsSection: FC = () => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isCheckingSubs, setIsCheckingSubs] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [channelStates, setChannelStates] = useState<ChannelVerificationState[]>(() =>
    createInitialChannelStates()
  );

  // Terminal guide state
  const [activeSkill, setActiveSkill] = useState<ClaudeSkillItem>(CLAUDE_SKILLS_VAULT[0]);
  const [terminalMode, setTerminalMode] = useState<TerminalInstallMode>('project');
  const [typedChars, setTypedChars] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [copiedTerminal, setCopiedTerminal] = useState(false);
  const [lastDownloadedId, setLastDownloadedId] = useState<string | null>(null);

  const terminalBoxRef = useRef<HTMLDivElement>(null);

  const summary = useMemo(() => evaluateSubscriptionMap(channelStates), [channelStates]);
  const terminalLines = useMemo(
    () => buildTerminalLines(activeSkill, terminalMode),
    [activeSkill, terminalMode]
  );

  const totalTerminalChars = useMemo(
    () => terminalLines.reduce((sum, line) => sum + line.text.length + 1, 0),
    [terminalLines]
  );

  const runSubscriptionCheck = async (accessToken: string) => {
    setIsCheckingSubs(true);
    setAuthNotice(null);
    setChannelStates(
      REQUIRED_YOUTUBE_CHANNELS.map((ch) => ({
        id: ch.id,
        label: ch.label,
        channelName: ch.channelName,
        handle: ch.handle,
        url: ch.url,
        status: 'checking',
        resolvedChannelId: null,
      }))
    );

    try {
      const results = await verifyAllChannelSubscriptions(accessToken);
      setChannelStates(results);
      const nextSummary = evaluateSubscriptionMap(results);
      if (!nextSummary.allSubscribed) {
        setAuthNotice(
          `Subscribed to ${nextSummary.subscribedCount} of ${nextSummary.totalCount} channels. Subscribe to ${nextSummary.missingChannelNames.join(
            ', '
          )} and click Re-check Subscriptions to unlock all 9 skills.`
        );
      }
    } catch (err) {
      if (err instanceof YoutubeAuthError && (err.status === 401 || err.status === 403)) {
        clearYoutubeAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setChannelStates(createInitialChannelStates());
        setAuthNotice(
          'YouTube subscription permission is required or your session expired. Please sign in with Google again.'
        );
      } else {
        setChannelStates(
          REQUIRED_YOUTUBE_CHANNELS.map((ch) => ({
            id: ch.id,
            label: ch.label,
            channelName: ch.channelName,
            handle: ch.handle,
            url: ch.url,
            status: 'error',
            resolvedChannelId: null,
          }))
        );
        setAuthNotice(
          err instanceof Error
            ? err.message
            : 'Unable to check YouTube subscriptions right now. Please try again.'
        );
      }
    } finally {
      setIsCheckingSubs(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initYoutubeAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void runSubscriptionCheck(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
        setChannelStates(createInitialChannelStates());
      }
    );
    return unsubscribe;
  }, []);

  // Typewriter animation for terminal install guide
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTypedChars(totalTerminalChars);
      return;
    }

    setTypedChars(0);
    let current = 0;
    const timer = window.setInterval(() => {
      current += 3;
      if (current >= totalTerminalChars) {
        setTypedChars(totalTerminalChars);
        window.clearInterval(timer);
      } else {
        setTypedChars(current);
      }
    }, 18);

    return () => window.clearInterval(timer);
  }, [totalTerminalChars, replayNonce]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignInForYoutube();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await runSubscriptionCheck(result.accessToken);
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in was cancelled. Allow pop-ups and sign in with Google to verify your subscriptions.'
          : err instanceof Error
          ? err.message
          : 'Sign-in failed. Please allow pop-ups and try again.';
      setAuthNotice(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutYoutubeAuth();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(null);
    setChannelStates(createInitialChannelStates());
  };

  const handleDownloadSkill = (skill: ClaudeSkillItem) => {
    const payload = buildSkillDownloadPayload(skill, summary.allSubscribed);
    if (!payload.allowed) {
      setAuthNotice(
        'Downloads stay locked until all 3 YouTube channels are verified subscribed.'
      );
      return;
    }

    const blob = new Blob([payload.content], { type: 'text/markdown;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = payload.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    setLastDownloadedId(skill.id);
    window.setTimeout(() => setLastDownloadedId(null), 2600);
  };

  const handleInspectInstall = (skill: ClaudeSkillItem) => {
    setActiveSkill(skill);
    setTerminalMode(skill.recommendedEnv);
    setReplayNonce((n) => n + 1);
    terminalBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCopyTerminalCommands = async () => {
    const commandsOnly = terminalLines
      .filter((line) => line.kind === 'command')
      .map((line) => line.text)
      .join('\n');
    try {
      await navigator.clipboard.writeText(commandsOnly);
      setCopiedTerminal(true);
      window.setTimeout(() => setCopiedTerminal(false), 2000);
    } catch {
      setCopiedTerminal(false);
    }
  };

  // Compute rendered characters per line for the typewriter animation
  let remainingChars = typedChars;
  const visibleLines = terminalLines.map((line) => {
    const len = line.text.length;
    if (remainingChars <= 0) {
      return { ...line, shown: '', active: false };
    }
    const take = Math.min(len, remainingChars);
    const isLineActive = remainingChars <= len;
    remainingChars -= len + 1;
    return {
      ...line,
      shown: line.text.slice(0, take),
      active: isLineActive,
    };
  });

  return (
    <div className="space-y-20">
      {/* ── Step 1: 3-Channel YouTube Subscription Verification Gate ── */}
      <section aria-labelledby="skills-gate-heading" className="scroll-mt-24">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="eyebrow label">Claude Code &amp; Desktop · Video Skills Vault</div>
            <h2
              id="skills-gate-heading"
              className="h2"
              style={{ fontSize: 'clamp(32px, 4.4vw, 60px)' }}
            >
              Subscribe to <em>Unlock</em>
            </h2>
          </div>
          <p className="text-base leading-relaxed max-w-md m-0" style={{ color: 'var(--ink)', opacity: 0.86 }}>
            All 9 video-editing Claude <code>SKILL.md</code> files are free to download once our system verifies your subscription across all three YouTube channels.
          </p>
        </div>

        {/* Three Required YouTube Channel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {REQUIRED_YOUTUBE_CHANNELS.map((channel, index) => {
            const state = channelStates.find((s) => s.id === channel.id);
            const status = state?.status || 'idle';

            return (
              <article
                key={channel.id}
                className="card-paper flex flex-col justify-between gap-5"
                style={{
                  borderColor:
                    status === 'subscribed'
                      ? 'var(--deep)'
                      : status === 'not_subscribed'
                      ? 'var(--red)'
                      : 'var(--line)',
                }}
              >
                <div>
                  <div
                    className="flex items-center justify-between gap-3 pb-3 mb-4 border-b"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span className="inline-flex items-center gap-2 label" style={{ color: 'var(--red)' }}>
                      <Youtube className="w-4 h-4" aria-hidden="true" />
                      0{index + 1} · {channel.label}
                    </span>
                    <span
                      className="font-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded-full"
                      style={{
                        background:
                          status === 'subscribed'
                            ? 'var(--deep)'
                            : status === 'not_subscribed'
                            ? 'rgba(200, 35, 26, 0.12)'
                            : 'var(--cream)',
                        color: status === 'subscribed' ? 'var(--cream)' : 'var(--deep)',
                      }}
                    >
                      {status === 'checking'
                        ? 'Checking...'
                        : status === 'subscribed'
                        ? 'Subscribed ✓'
                        : status === 'not_subscribed'
                        ? 'Not Subscribed'
                        : status === 'error'
                        ? 'Check Needed'
                        : 'Locked'}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
                    {channel.channelName}
                  </h3>
                  <p className="font-mono text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--red)' }}>
                    {channel.handle}
                  </p>
                  <p className="text-sm leading-relaxed mt-3" style={{ color: 'var(--ink)', opacity: 0.88 }}>
                    {channel.description}
                  </p>
                </div>

                <div className="pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--line)' }}>
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`btn w-full justify-between ${
                      status === 'subscribed' ? 'btn--ghost' : ''
                    }`}
                  >
                    <span>
                      {status === 'subscribed' ? 'View Channel' : 'Subscribe on YouTube'}
                    </span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Live Verification Panel */}
        <div
          className="card-paper"
          style={{
            background: summary.allSubscribed ? 'var(--paper)' : 'var(--cream-2)',
            borderColor: 'var(--deep)',
          }}
        >
          {isCheckingAuth ? (
            <div className="flex items-center gap-3 py-2" style={{ color: 'var(--deep)' }}>
              <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span className="font-mono text-xs uppercase tracking-widest">
                Checking authentication state...
              </span>
            </div>
          ) : needsAuth ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="label inline-flex items-center gap-2" style={{ color: 'var(--red)' }}>
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  STEP 1 &amp; 2 · SUBSCRIBE &amp; VERIFY WITH YOUTUBE
                </div>
                <h3 className="font-extrabold text-2xl sm:text-3xl tracking-tight" style={{ color: 'var(--deep)' }}>
                  Verify your subscriptions to unlock all 9 skills.
                </h3>
                <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
                  Subscribe to all three YouTube channels above, then sign in with Google so Digital Lab can check your YouTube subscriptions—with your permission—and immediately unlock downloads.
                </p>
              </div>

              <div className="flex flex-col items-start lg:items-end gap-3 flex-shrink-0">
                <button
                  type="button"
                  className="gsi-material-button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                >
                  <div className="gsi-material-button-state" />
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block', width: '20px', height: '20px' }}
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                    </span>
                    <span style={{ display: 'none' }}>Sign in with Google</span>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div
                  className="label inline-flex items-center gap-2"
                  style={{ color: summary.allSubscribed ? 'var(--deep)' : 'var(--red)' }}
                >
                  {summary.allSubscribed ? (
                    <Unlock className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  )}
                  {summary.allSubscribed
                    ? `VERIFIED (${summary.subscribedCount} / ${summary.totalCount}) · DOWNLOADS UNLOCKED`
                    : `VERIFICATION STATUS · ${summary.subscribedCount} / ${summary.totalCount} CHANNELS VERIFIED`}
                </div>
                <h3 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
                  {summary.allSubscribed
                    ? `Thank you${user?.displayName ? `, ${user.displayName}` : ''}! All 9 skills are unlocked.`
                    : `Signed in as ${user?.email || user?.displayName || 'Google Account'}`}
                </h3>
                {isCheckingSubs && (
                  <p className="font-mono text-xs uppercase tracking-wider" style={{ color: 'var(--red)' }}>
                    Checking YouTube subscriptions live across @echoesofempire-avi, @imavinashpandit, and @InvincibleAvinash...
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="btn"
                  disabled={isCheckingSubs || !token}
                  onClick={() => token && void runSubscriptionCheck(token)}
                >
                  <RefreshCw className={`w-4 h-4 ${isCheckingSubs ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{isCheckingSubs ? 'Checking...' : 'Re-check Subscriptions'}</span>
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => void handleSignOut()}>
                  Sign out
                </button>
              </div>
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="mt-5 pt-4 border-t font-mono text-xs leading-relaxed"
              style={{ borderColor: 'var(--line)', color: 'var(--red)' }}
            >
              {authNotice}
            </div>
          )}
        </div>
      </section>

      {/* ── Step 2: 9 Claude Video Editing Skill.md Files ── */}
      <section aria-labelledby="claude-skills-grid-heading">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="eyebrow label">9 Video Editing Skills · SKILL.md Library</div>
            <h2
              id="claude-skills-grid-heading"
              className="h2"
              style={{ fontSize: 'clamp(32px, 4.4vw, 60px)' }}
            >
              Claude <em>Skills</em>
            </h2>
          </div>
          <p className="text-base leading-relaxed max-w-md m-0" style={{ color: 'var(--ink)', opacity: 0.86 }}>
            Built for video storytelling, pacing, rough-cut organization, FFmpeg automation, subtitles, and YouTube packaging.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CLAUDE_SKILLS_VAULT.map((skill) => {
            const isSelectedInTerminal = activeSkill.id === skill.id;
            const downloaded = lastDownloadedId === skill.id;

            return (
              <article
                key={skill.id}
                className="card-paper flex flex-col justify-between gap-5"
                style={{
                  borderColor: isSelectedInTerminal ? 'var(--red)' : 'var(--line)',
                }}
              >
                <div>
                  <div
                    className="flex items-center justify-between gap-2 pb-3 mb-3 border-b"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span className="label" style={{ color: 'var(--red)' }}>
                      {skill.num} · {skill.category}
                    </span>
                    <span
                      className="font-mono text-[11px] px-2 py-0.5 rounded"
                      style={{ background: 'var(--cream)', color: 'var(--deep)' }}
                    >
                      {skill.fileName}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-xl sm:text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
                    {skill.title}
                  </h3>
                  <p className="font-mono text-[11px] mt-1 break-all" style={{ color: 'var(--deep)', opacity: 0.68 }}>
                    .claude/skills/{skill.slug}/SKILL.md
                  </p>
                  <p className="text-sm leading-relaxed mt-3" style={{ color: 'var(--ink)', opacity: 0.9 }}>
                    {skill.summary}
                  </p>

                  <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--line)' }}>
                    <div className="label mb-2" style={{ color: 'var(--deep)', opacity: 0.72 }}>
                      Requirements
                    </div>
                    <ul className="space-y-1 text-xs sm:text-sm" style={{ color: 'var(--deep)' }}>
                      {skill.requirements.map((req) => (
                        <li key={req} className="flex items-start gap-2">
                          <span style={{ color: 'var(--red)' }} aria-hidden="true">
                            ·
                          </span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t flex flex-col gap-2.5" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    disabled={!summary.allSubscribed}
                    onClick={() => handleDownloadSkill(skill)}
                    className={`btn w-full justify-between ${
                      !summary.allSubscribed ? 'opacity-65 cursor-not-allowed' : ''
                    }`}
                    title={
                      summary.allSubscribed
                        ? `Download ${skill.slug}-SKILL.md`
                        : 'Subscribe to all 3 YouTube channels and verify with Google to unlock'
                    }
                  >
                    <span>
                      {downloaded
                        ? 'Downloaded SKILL.md ✓'
                        : summary.allSubscribed
                        ? 'Download SKILL.md'
                        : 'Locked · Subscribe to Unlock'}
                    </span>
                    {summary.allSubscribed ? (
                      downloaded ? (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Download className="w-4 h-4" aria-hidden="true" />
                      )
                    ) : (
                      <Lock className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleInspectInstall(skill)}
                    className="btn btn--ghost w-full justify-between"
                  >
                    <span>Install Command in Terminal</span>
                    <Terminal className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ── Step 3: Animated Terminal Installation Guide ── */}
      <section ref={terminalBoxRef} aria-labelledby="terminal-guide-heading" className="scroll-mt-24">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="eyebrow label">Setup &amp; Usage · Interactive CLI Guide</div>
            <h2
              id="terminal-guide-heading"
              className="h2"
              style={{ fontSize: 'clamp(32px, 4.4vw, 60px)' }}
            >
              Terminal <em>Install</em>
            </h2>
          </div>
          <p className="text-base leading-relaxed max-w-md m-0" style={{ color: 'var(--ink)', opacity: 0.86 }}>
            Select any skill card above or choose an environment below to see the exact command sequence for installing a Claude <code>SKILL.md</code>.
          </p>
        </div>

        {/* Skill Quick-Select Strip */}
        <div className="flex flex-wrap gap-2 mb-5">
          {CLAUDE_SKILLS_VAULT.map((skill) => {
            const isActive = skill.id === activeSkill.id;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => handleInspectInstall(skill)}
                className="font-mono text-xs px-3 py-1.5 rounded-full transition-colors"
                style={{
                  background: isActive ? 'var(--red)' : 'var(--paper)',
                  color: isActive ? 'var(--cream)' : 'var(--deep)',
                  border: `1.5px solid ${isActive ? 'var(--red)' : 'var(--line)'}`,
                }}
              >
                {skill.num} · {skill.slug}
              </button>
            );
          })}
        </div>

        {/* Terminal Window Frame */}
        <div className="lab-terminal" role="region" aria-label="Animated terminal installation guide">
          <div className="lab-terminal__bar">
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="lab-terminal__dot lab-terminal__dot--red" />
              <span className="lab-terminal__dot lab-terminal__dot--amber" />
              <span className="lab-terminal__dot lab-terminal__dot--cream" />
              <span className="font-mono text-xs ml-2 opacity-80">
                zsh — claude-skills/{activeSkill.slug}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['project', 'Claude Code (Project)'],
                  ['global', 'Claude Code (Global)'],
                  ['desktop', 'Claude Desktop'],
                ] as Array<[TerminalInstallMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setTerminalMode(mode);
                    setReplayNonce((n) => n + 1);
                  }}
                  className={`lab-terminal__tab ${terminalMode === mode ? 'is-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="lab-terminal__body">
            {visibleLines.map((line, i) => {
              const isStarted = line.shown.length > 0 || line.active;
              const showCursor =
                line.active ||
                (typedChars >= totalTerminalChars && i === visibleLines.length - 1);

              return (
                <div key={line.id} className={`lab-terminal__line lab-terminal__line--${line.kind}`}>
                  {line.kind === 'command' && isStarted && (
                    <span className="lab-terminal__prompt" aria-hidden="true">
                      $
                    </span>
                  )}
                  <span>{line.shown}</span>
                  {showCursor && <span className="lab-terminal__cursor" aria-hidden="true" />}
                </div>
              );
            })}
          </div>

          <div className="lab-terminal__foot">
            <div className="font-mono text-xs opacity-80">
              Active file: <strong style={{ color: 'var(--cream)' }}>{activeSkill.slug}-SKILL.md</strong> ·{' '}
              {terminalMode === 'project'
                ? 'Installs inside current repository'
                : terminalMode === 'global'
                ? 'Installs for every Claude Code session'
                : 'Packages folder for Claude Desktop upload'}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setReplayNonce((n) => n + 1)}
                className="lab-terminal__action"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replay</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyTerminalCommands()}
                className="lab-terminal__action"
              >
                {copiedTerminal ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedTerminal ? 'Copied ✓' : 'Copy Commands'}</span>
              </button>
              {summary.allSubscribed && (
                <button
                  type="button"
                  onClick={() => handleDownloadSkill(activeSkill)}
                  className="btn"
                >
                  <span>Download {activeSkill.num}</span>
                  <ArrowIcon />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
