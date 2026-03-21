import { cli, Strategy } from '@jackwener/opencli/registry';
import { execSync } from 'child_process';

cli({
  site: 'hot-digest',
  name: 'aggregate',
  description: 'Cross-platform trending aggregator (zhihu + bilibili + weibo)',
  strategy: Strategy.PUBLIC,
  browser: false,
  args: [
    { name: 'limit', type: 'int', default: 10, help: 'Items per source' },
    { name: 'sources', type: 'str', default: 'zhihu,bilibili,weibo', help: 'Comma-separated sources' },
  ],
  columns: ['rank', 'source', 'title', 'heat'],
  func: async (_page, kwargs) => {
    const sources = (kwargs.sources as string).split(',').map(s => s.trim());
    const allItems: { source: string; title: string; heat: string }[] = [];

    for (const src of sources) {
      try {
        const raw = execSync(
          `opencli ${src} hot --limit ${kwargs.limit} -f json`,
          { encoding: 'utf-8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] }
        );
        const items = JSON.parse(raw);
        for (const item of items) {
          allItems.push({
            source: src,
            title: item.title || item.name || '',
            heat: item.heat || item.score || item.hot || '',
          });
        }
      } catch {
        // One source failing should not affect others
      }
    }

    return allItems.map((item, i) => ({
      rank: i + 1,
      ...item,
    }));
  },
});
