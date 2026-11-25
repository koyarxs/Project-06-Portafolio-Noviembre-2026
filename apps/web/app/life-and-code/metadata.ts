import type { Metadata } from 'next';
import { blogPath, blogTitle } from '../../lib/life-code/content';
import { siteUrl } from '../../lib/seo';

export function lifeMetadata({ title, description, path, article, image, noindex }: {
  title: string; description: string; path: string; article?: { date: string; tags: string[] }; image?: string; noindex?: boolean;
}): Metadata {
  const canonical = new URL(path, siteUrl);
  const images = [new URL(image || `${blogPath}/opengraph-image`, siteUrl)];
  return {
    title: { absolute: title }, description, alternates: { canonical },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      ...(article ? { type: 'article', publishedTime: article.date, tags: article.tags, authors: ['Yerko Barrera Pantoja'] } : { type: 'website' }),
      title, description, url: canonical, siteName: blogTitle, locale: 'es_CL', images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
