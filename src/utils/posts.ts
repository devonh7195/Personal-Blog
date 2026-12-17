import { getCollection, type CollectionEntry } from 'astro:content';

export type WritingEntry = CollectionEntry<'writing'>;

export interface EnrichedPost {
  entry: WritingEntry;
  slug: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  tags: string[];
  primaryTag: string;
  year: number;
  wordCount: number;
  readingMinutes: number;
  readingTimeLabel: string;
  ogImage?: string;
  sourceUrl?: string;
}

const WORDS_PER_MINUTE = 225;

/**
 * Strips common Markdown syntax to produce an accurate prose word count.
 */
export function countWords(markdown = ''): number {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]/g, ' ')
    .trim();

  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function calculateReadingTime(markdown = ''): {
  wordCount: number;
  minutes: number;
  label: string;
} {
  const wordCount = countWords(markdown);
  const minutes = Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
  return {
    wordCount,
    minutes,
    label: `${minutes} min read`,
  };
}

/**
 * Formats a Date in UTC to avoid off-by-one-day shifts from date-only frontmatter strings.
 */
export function formatDate(
  date: Date,
  variant: 'full' | 'short' | 'monthDay' | 'iso' = 'short',
): string {
  if (variant === 'iso') {
    return date.toISOString().slice(0, 10);
  }
  if (variant === 'monthDay') {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    }).format(date);
  }
  if (variant === 'full') {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function toTopicSlug(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getPublishedPosts(): Promise<EnrichedPost[]> {
  const entries = await getCollection('writing', ({ data }) => !data.draft);

  return entries
    .map((entry) => {
      const { wordCount, minutes, label } = calculateReadingTime(entry.body ?? '');
      const slug = entry.id.replace(/\.md$/i, '');
      const pubDate = entry.data.pubDate;

      return {
        entry,
        slug,
        title: entry.data.title,
        description: entry.data.description,
        pubDate,
        updatedDate: entry.data.updatedDate,
        tags: entry.data.tags,
        primaryTag: entry.data.tags[0],
        year: pubDate.getUTCFullYear(),
        wordCount,
        readingMinutes: minutes,
        readingTimeLabel: label,
        ogImage: entry.data.ogImage,
        sourceUrl: entry.data.sourceUrl,
      };
    })
    .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
}

export function getAllTopics(posts: EnrichedPost[]): { name: string; slug: string; count: number }[] {
  const counts = new Map<string, { name: string; count: number }>();

  for (const post of posts) {
    for (const tag of post.tags) {
      const key = toTopicSlug(tag);
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: tag, count: 1 });
      }
    }
  }

  return Array.from(counts.entries())
    .map(([slug, { name, count }]) => ({ name, slug, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function groupPostsByYear(posts: EnrichedPost[]): Array<{ year: number; posts: EnrichedPost[] }> {
  const grouped = new Map<number, EnrichedPost[]>();

  for (const post of posts) {
    const list = grouped.get(post.year) ?? [];
    list.push(post);
    grouped.set(post.year, list);
  }

  return Array.from(grouped.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({ year, posts: items }));
}
