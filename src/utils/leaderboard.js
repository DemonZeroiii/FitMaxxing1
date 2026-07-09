import { fetchOnlineLeaderboards, saveOnlineEntry } from '../services/leaderboardService';

const STORAGE_KEY = 'fitmaxxing-leaderboards';

const defaultLeaderboards = {
  sprint: [
    { name: 'Ava', reps: 24, time: 60, mode: 'Solo Sprint' },
    { name: 'Milo', reps: 21, time: 60, mode: 'Solo Sprint' },
  ],
  endurance: [
    { name: 'Noah', reps: 18, time: 90, mode: 'Endurance Push' },
  ],
};

export async function getLeaderboards() {
  try {
    const remote = await fetchOnlineLeaderboards();
    if (remote && remote.length > 0) {
      const grouped = {
        sprint: remote.filter((item) => item.mode_id === 'sprint').map((item) => ({ name: item.name, reps: item.reps, time: item.time, mode: item.mode_title })),
        endurance: remote.filter((item) => item.mode_id === 'endurance').map((item) => ({ name: item.name, reps: item.reps, time: item.time, mode: item.mode_title })),
      };
      return grouped;
    }
  } catch {
    // fall back to local storage if online sync is unavailable
  }

  if (typeof window === 'undefined') {
    return defaultLeaderboards;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultLeaderboards;
    }

    const parsed = JSON.parse(raw);
    return {
      sprint: Array.isArray(parsed?.sprint) ? parsed.sprint : defaultLeaderboards.sprint,
      endurance: Array.isArray(parsed?.endurance) ? parsed.endurance : defaultLeaderboards.endurance,
    };
  } catch {
    return defaultLeaderboards;
  }
}

export function saveLeaderboards(leaderboards) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(leaderboards));
}

export async function addLeaderboardEntry(modeId, entry) {
  const leaderboards = await getLeaderboards();
  const nextEntries = [...(leaderboards[modeId] || []), entry]
    .sort((left, right) => right.reps - left.reps || left.time - right.time || left.name.localeCompare(right.name))
    .slice(0, 10);

  const nextLeaderboards = {
    ...leaderboards,
    [modeId]: nextEntries,
  };

  saveLeaderboards(nextLeaderboards);
  try {
    await saveOnlineEntry(modeId, entry);
  } catch {
    // ignore sync failures and keep the local copy
  }

  return nextLeaderboards;
}
