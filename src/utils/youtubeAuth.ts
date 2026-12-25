import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { REQUIRED_YOUTUBE_CHANNELS } from '../data/claudeSkillsData.ts';
import {
  normalizeYoutubeHandle,
  type ChannelVerificationState,
} from './skillsGateLogic.ts';

const SCOPES = ['https://www.googleapis.com/auth/youtube.readonly'];

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export class YoutubeAuthError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'YoutubeAuthError';
    this.status = status;
  }
}

export function initYoutubeAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
): Unsubscribe {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function googleSignInForYoutube(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    provider.setCustomParameters({
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
    });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new YoutubeAuthError('Google sign-in did not return a YouTube access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function clearYoutubeAccessToken(): void {
  cachedAccessToken = null;
}

export async function logoutYoutubeAuth(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

interface YoutubeChannelResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
  };
}

interface YoutubeSubscriptionsResponse {
  items?: Array<{
    snippet?: {
      resourceId?: {
        channelId?: string;
      };
    };
  }>;
  error?: {
    code?: number;
    message?: string;
  };
}

async function resolveChannelIdByHandle(
  handle: string,
  accessToken: string
): Promise<string | null> {
  const cleanHandle = normalizeYoutubeHandle(handle);
  const url = `https://www.googleapis.com/youtube/v3/channels?part=id,snippet&forHandle=${encodeURIComponent(
    cleanHandle
  )}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401 || res.status === 403) {
    const errData = (await res.json().catch(() => null)) as YoutubeChannelResponse | null;
    throw new YoutubeAuthError(
      errData?.error?.message || 'YouTube permission expired or was not granted.',
      res.status
    );
  }

  if (!res.ok) {
    throw new YoutubeAuthError(`Unable to look up YouTube channel @${cleanHandle}.`, res.status);
  }

  const data = (await res.json()) as YoutubeChannelResponse;
  return data.items?.[0]?.id || null;
}

export async function verifyAllChannelSubscriptions(
  accessToken: string
): Promise<ChannelVerificationState[]> {
  if (!accessToken) {
    throw new YoutubeAuthError('Please sign in with Google to verify your subscriptions.', 401);
  }

  const resolvedEntries = await Promise.all(
    REQUIRED_YOUTUBE_CHANNELS.map(async (channel) => {
      const channelId = await resolveChannelIdByHandle(channel.handle, accessToken);
      return { channel, channelId };
    })
  );

  const results = await Promise.all(
    resolvedEntries.map(async ({ channel, channelId }): Promise<ChannelVerificationState> => {
      if (!channelId) {
        return {
          id: channel.id,
          label: channel.label,
          channelName: channel.channelName,
          handle: channel.handle,
          url: channel.url,
          status: 'error',
          resolvedChannelId: null,
        };
      }

      const subUrl = `https://www.googleapis.com/youtube/v3/subscriptions?part=id,snippet&mine=true&forChannelId=${encodeURIComponent(
        channelId
      )}&maxResults=5`;
      const subRes = await fetch(subUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (subRes.status === 401 || subRes.status === 403) {
        const errData = (await subRes.json().catch(() => null)) as YoutubeSubscriptionsResponse | null;
        throw new YoutubeAuthError(
          errData?.error?.message || 'Unable to verify YouTube subscriptions. Please sign in again.',
          subRes.status
        );
      }

      if (!subRes.ok) {
        throw new YoutubeAuthError('YouTube subscription lookup returned an unexpected error.', subRes.status);
      }

      const subData = (await subRes.json()) as YoutubeSubscriptionsResponse;
      const isSubscribed = Boolean(subData.items && subData.items.length > 0);

      return {
        id: channel.id,
        label: channel.label,
        channelName: channel.channelName,
        handle: channel.handle,
        url: channel.url,
        status: isSubscribed ? 'subscribed' : 'not_subscribed',
        resolvedChannelId: channelId,
      };
    })
  );

  return results;
}
