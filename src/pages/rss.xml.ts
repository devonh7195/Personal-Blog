import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config/site';
import { getPublishedPosts } from '../utils/posts';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();

  return rss({
    title: SITE.siteTitle,
    description: SITE.description,
    site: context.site ?? SITE.siteUrl,
    trailingSlash: false,
    stylesheet: '/rss.xsl',
    items: posts.map((post) => ({
      title: post.title,
      description: post.description,
      pubDate: post.pubDate,
      link: `/writing/${post.slug}`,
      categories: post.tags,
    })),
    customData: '<language>en-us</language>',
  });
}
