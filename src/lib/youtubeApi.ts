import { auth } from './firebase';

export interface YouTubeSummaryResponse {
  videoId: string;
  canonicalUrl: string;
  title: string;
  channelName: string;
  category: string;
  summary: string;
  sources: Array<{ url: string; title?: string }>;
}

export async function requestYouTubeSummary(params: {
  url: string;
  title?: string;
  creator?: string;
}): Promise<YouTubeSummaryResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu.');
  }

  const idToken = await user.getIdToken();
  const response = await fetch('/api/youtube/summarize', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      url: params.url,
      title: params.title || '',
      creator: params.creator || '',
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<YouTubeSummaryResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Gagal membuat ringkasan AI untuk video ini.');
  }

  return {
    videoId: data.videoId || '',
    canonicalUrl: data.canonicalUrl || params.url,
    title: data.title || '',
    channelName: data.channelName || '',
    category: data.category || '',
    summary: data.summary || '',
    sources: Array.isArray(data.sources) ? data.sources : [],
  };
}
