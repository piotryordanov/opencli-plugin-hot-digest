/**
 * Hot-Digest aggregate command — multi-source hot-list aggregation.
 *
 * Fetches trending/hot items from multiple sources and merges them
 * into a single flat list with a "source" column prefix.
 */
import { cli, Strategy } from '@jackwener/opencli/registry';

// Per-source fetch logic — each returns an array of { title, heat }
// All run inside page.evaluate() for consistent browser-cookie context.

interface SourceDef {
  /** Domain to navigate to before fetching (for cookie auth) */
  domain: string;
  /** JS code string for page.evaluate() — must return Array<{ title, heat }> */
  evalScript: (limit: number) => string;
}

const SOURCES: Record<string, SourceDef> = {
  zhihu: {
    domain: 'https://www.zhihu.com',
    evalScript: (limit) => `(async () => {
      const res = await fetch('https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total?limit=${limit}', { credentials: 'include' });
      const text = await res.text();
      const d = JSON.parse(text.replace(/(\"id\"\\s*:\\s*)(\\d{16,})/g, '$1"$2"'));
      return (d?.data || []).slice(0, ${limit}).map(item => ({
        title: item.target?.title || '',
        heat: item.detail_text || '',
      }));
    })()`,
  },

  weibo: {
    domain: 'https://weibo.com',
    evalScript: (limit) => `(async () => {
      const resp = await fetch('/ajax/statuses/hot_band', { credentials: 'include' });
      if (!resp.ok) return [];
      const data = await resp.json();
      if (!data.ok) return [];
      return (data.data?.band_list || []).slice(0, ${limit}).map(item => ({
        title: item.word || '',
        heat: String(item.num || 0),
      }));
    })()`,
  },

  bilibili: {
    domain: 'https://www.bilibili.com',
    evalScript: (limit) => `(async () => {
      const res = await fetch('https://api.bilibili.com/x/web-interface/popular?ps=${limit}&pn=1', { credentials: 'include' });
      const data = await res.json();
      return (data?.data?.list || []).slice(0, ${limit}).map(item => ({
        title: item.title || '',
        heat: String(item.stat?.view || 0),
      }));
    })()`,
  },

  v2ex: {
    domain: 'https://www.v2ex.com',
    evalScript: (limit) => `(async () => {
      const res = await fetch('https://www.v2ex.com/api/topics/hot.json');
      const data = await res.json();
      return (data || []).slice(0, ${limit}).map(item => ({
        title: item.title || '',
        heat: String(item.replies || 0),
      }));
    })()`,
  },

  stackoverflow: {
    domain: 'https://stackoverflow.com',
    evalScript: (limit) => `(async () => {
      const res = await fetch('https://api.stackexchange.com/2.3/questions?order=desc&sort=hot&site=stackoverflow&pagesize=${limit}');
      const data = await res.json();
      return (data?.items || []).slice(0, ${limit}).map(item => ({
        title: item.title || '',
        heat: String(item.score || 0),
      }));
    })()`,
  },

  reddit: {
    domain: 'https://www.reddit.com',
    evalScript: (limit) => `(async () => {
      const res = await fetch('/hot.json?limit=${limit}&raw_json=1', { credentials: 'include' });
      const d = await res.json();
      return (d?.data?.children || []).slice(0, ${limit}).map(c => ({
        title: c.data.title || '',
        heat: String(c.data.score || 0),
      }));
    })()`,
  },

  'linux-do': {
    domain: 'https://linux.do',
    evalScript: (limit) => `(async () => {
      const res = await fetch('/top.json?period=weekly', { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json();
      return (data?.topic_list?.topics || []).slice(0, ${limit}).map(t => ({
        title: t.title || '',
        heat: String(t.views || 0),
      }));
    })()`,
  },
};

cli({
  site: 'hot-digest',
  name: 'aggregate',
  description: '聚合多平台热榜 (Aggregate hot lists from multiple sources)',
  strategy: Strategy.COOKIE,
  browser: true,
  args: [
    {
      name: 'sources',
      type: 'str',
      default: 'zhihu,weibo',
      help: `Comma-separated sources: ${Object.keys(SOURCES).join(', ')}`,
    },
    {
      name: 'limit',
      type: 'int',
      default: 5,
      help: 'Number of items per source',
    },
  ],
  columns: ['rank', 'source', 'title', 'heat'],
  func: async (page, kwargs) => {
    const sourceNames = (kwargs.sources as string)
      .split(',')
      .map(s => s.trim())
      .filter(s => s in SOURCES);
    const limit = (kwargs.limit as number) || 5;
    const allItems: { rank: number; source: string; title: string; heat: string }[] = [];
    let globalRank = 1;

    for (const name of sourceNames) {
      const src = SOURCES[name];
      try {
        await page.goto(src.domain);
        const data = await page.evaluate(src.evalScript(limit));
        const items = Array.isArray(data) ? data : [];
        for (const item of items) {
          allItems.push({
            rank: globalRank++,
            source: name,
            title: item.title,
            heat: item.heat,
          });
        }
      } catch {
        // Skip failed sources silently
      }
    }

    return allItems;
  },
});
