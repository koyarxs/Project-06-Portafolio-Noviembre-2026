import 'server-only';
import type { Snapshot } from './content';

export type Provider = Snapshot['provider'];
export type ProviderOptions = { github: boolean; wakatime: boolean; spotify: boolean; repositories: string[]; wakaProjects: string[] };
export const providers: Provider[] = ['github', 'wakatime', 'spotify'];
export const defaultProviders: ProviderOptions = { github: false, wakatime: false, spotify: false, repositories: [], wakaProjects: [] };
export const isProvider = (value: unknown): value is Provider => providers.some(provider => provider === value);

const account = 'koyarxs';
const finishedDay = (date: Date) => date.toISOString().slice(0, 10);
function windowStart(now: Date) {
  const first = new Date(now);
  first.setUTCDate(first.getUTCDate() - 29);
  first.setUTCHours(0, 0, 0, 0);
  return first;
}

async function getJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000), redirect: 'manual', cache: 'no-store' });
  if (!response.ok) throw new Error('Provider unavailable');
  return response.json() as Promise<T>;
}

type GithubCommit = { sha: string; author: { login: string } | null; commit: { author: { date: string } } };
async function github(options: ProviderOptions, now: Date): Promise<Snapshot> {
  if (!options.repositories.length) throw new Error('No public projects selected');
  const first = windowStart(now);
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'YB-Veltrix-LifeCode' };
  const projects = await Promise.all(options.repositories.map(async name => {
    const repository = await getJson<{ private: boolean; owner: { login: string }; name: string }>(
      `https://api.github.com/repos/${account}/${encodeURIComponent(name)}`, { headers });
    if (repository.private !== false || repository.owner?.login?.toLowerCase() !== account || repository.name.toLowerCase() !== name.toLowerCase())
      throw new Error('Repository is not public');
    const query = new URLSearchParams({ author: account, since: first.toISOString(), until: now.toISOString(), per_page: '100' });
    const commits = await getJson<GithubCommit[]>(`https://api.github.com/repos/${account}/${encodeURIComponent(name)}/commits?${query}`, { headers });
    if (!Array.isArray(commits)) throw new Error('Invalid GitHub response');
    return { name, commits: commits.filter(commit => commit.author?.login?.toLowerCase() === account &&
      commit.commit.author.date >= first.toISOString() && commit.commit.author.date <= now.toISOString()), capped: commits.length === 100 };
  }));
  const days = new Map<string, number>();
  const seen = new Set<string>();
  for (const project of projects) for (const commit of project.commits) {
    if (seen.has(commit.sha)) continue;
    seen.add(commit.sha);
    const date = commit.commit.author.date.slice(0, 10);
    days.set(date, (days.get(date) ?? 0) + 1);
  }
  return { provider: 'github', syncedAt: now.toISOString(),
    days: Array.from({ length: 30 }, (_, i) => {
      const date = finishedDay(new Date(first.getTime() + i * 86400000));
      return { date, value: days.get(date) ?? 0 };
    }),
    projects: projects.map(project => ({ name: project.name, commits: project.commits.length, capped: project.capped,
      url: `https://github.com/${account}/${encodeURIComponent(project.name)}` })),
  };
}

type WakaDay = {
  range: { date: string }; grand_total: { total_seconds: number }; languages?: { name: string; total_seconds: number }[];
};
const seconds = (value: number) => Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
async function wakatime(options: ProviderOptions, now: Date): Promise<Snapshot> {
  const token = process.env.LIFE_CODE_WAKATIME_TOKEN;
  if (!token || !options.wakaProjects.length) throw new Error('Authorization and public projects required');
  const first = windowStart(now);
  const start = finishedDay(first), end = finishedDay(now);
  const results = await Promise.all(options.wakaProjects.map(project => {
    const query = new URLSearchParams({ start, end, timezone: 'America/Santiago', project });
    return getJson<{ data: WakaDay[] }>(`https://wakatime.com/api/v1/users/current/summaries?${query}`,
      { headers: { authorization: `Bearer ${token}` } });
  }));
  if (results.some(result => !Array.isArray(result.data))) throw new Error('Invalid WakaTime response');
  const days = new Map<string, number>();
  const languages = new Map<string, number>();
  for (const { data } of results) for (const day of data) {
    const date = day.range?.date ?? '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < start || date > end || !Number.isFinite(day.grand_total?.total_seconds)) continue;
    days.set(date, (days.get(date) ?? 0) + seconds(day.grand_total.total_seconds));
    for (const language of day.languages ?? []) {
      if (typeof language.name === 'string' && language.name.length < 36) {
        languages.set(language.name, (languages.get(language.name) ?? 0) + seconds(language.total_seconds));
      }
    }
  }
  return { provider: 'wakatime', syncedAt: now.toISOString(),
    days: [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value })),
    languages: [...languages].map(([name, time]) => ({ name, seconds: time })).sort((a, b) => b.seconds - a.seconds).slice(0, 6) };
}

type SpotifyTrack = { name: string; artists: { name: string }[]; external_urls: { spotify: string } };
async function spotify(now: Date): Promise<Snapshot> {
  const { LIFE_CODE_SPOTIFY_CLIENT_ID: id, LIFE_CODE_SPOTIFY_CLIENT_SECRET: secret, LIFE_CODE_SPOTIFY_REFRESH_TOKEN: refresh } = process.env;
  if (!id || !secret || !refresh) throw new Error('Authorization required');
  const grant = await getJson<{ access_token: string }>('https://accounts.spotify.com/api/token', {
    method: 'POST', headers: { authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }),
  });
  if (!grant.access_token) throw new Error('Invalid Spotify grant');
  const history = await getJson<{ items: { track: SpotifyTrack }[] }>('https://api.spotify.com/v1/me/player/recently-played?limit=10',
    { headers: { authorization: `Bearer ${grant.access_token}` } });
  if (!Array.isArray(history.items)) throw new Error('Invalid Spotify response');
  const tracks = new Map<string, NonNullable<Snapshot['tracks']>[number]>();
  for (const { track } of history.items) {
    const url = track?.external_urls?.spotify ?? '';
    if (/^https:\/\/open\.spotify\.com\/track\/[a-z0-9]+$/i.test(url) && !tracks.has(url)) tracks.set(url, {
      title: track.name.slice(0, 160), artist: track.artists.map(artist => artist.name).join(', ').slice(0, 160), url,
    });
  }
  return { provider: 'spotify', syncedAt: now.toISOString(), tracks: [...tracks.values()].slice(0, 5) };
}

export async function syncProvider(provider: Provider, options: ProviderOptions, now = new Date()) {
  if (provider === 'github') return github(options, now);
  if (provider === 'wakatime') return wakatime(options, now);
  return spotify(now);
}

export function providerOptions(data: Record<string, unknown>): ProviderOptions | null {
  const { github, wakatime, spotify, repositories, wakaProjects } = data;
  if (typeof github !== 'boolean' || typeof wakatime !== 'boolean' || typeof spotify !== 'boolean' ||
    !Array.isArray(repositories) || repositories.length > 4 ||
    repositories.some(name => typeof name !== 'string' || !/^[a-z0-9_][a-z0-9_.-]{0,99}$/i.test(name)) ||
    !Array.isArray(wakaProjects) || wakaProjects.length > 4 ||
    wakaProjects.some(name => typeof name !== 'string' || name.length > 100 || !name.trim() ||
      Array.from(name).some(character => character.charCodeAt(0) < 32))) return null;
  return { github, wakatime, spotify, repositories: [...new Set<string>(repositories)], wakaProjects: [...new Set<string>(wakaProjects)] };
}
