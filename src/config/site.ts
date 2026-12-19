export interface SiteConfig {
  /** Author display name shown in the header, metadata, and structured data. */
  name: string;
  /** Short initials rendered in the monogram favicon and social preview. */
  monogram: string;
  /** Primary site title used in page <title> tags and RSS feed. */
  siteTitle: string;
  /** Two- to three-sentence editorial intro displayed on the homepage. */
  intro: string;
  /** Concise meta description for search engines and social cards. */
  description: string;
  /** Optional role/title included in Person JSON-LD structured data. */
  jobTitle: string;
  /** Full LinkedIn profile URL. */
  linkedinUrl: string;
  /** Canonical live production URL (no trailing slash). */
  siteUrl: string;
  /**
   * Newsletter form submission endpoint (e.g. Formspree, Buttondown, ConvertKit).
   * Replace with your live form action URL to enable direct submissions.
   */
  newsletterEndpoint: string;
  /** Path to the default 1200x630 Open Graph preview image inside /public. */
  ogImage: string;
  /** Open Graph locale identifier. */
  locale: string;
}

export const SITE: SiteConfig = {
  name: 'Devon Hill',
  monogram: 'DH',
  siteTitle: 'Devon Hill',
  intro:
    'Notes on finance, technology, and the economics behind everyday stories. After a career spanning accounting, consulting, tech operations, compliance, and financial analysis, I write about where business strategy and incentives meet the real world. Occasional detours into careers, Chicago, and sports business.',
  description:
    'Notes on finance, technology, and the economics behind everyday stories—plus careers, Chicago, and sports business—by Devon Hill.',
  jobTitle: 'Senior Financial Analyst',
  linkedinUrl: 'https://www.linkedin.com/in/devon-hill-020746a8',
  siteUrl: 'https://devontypes.com',
  newsletterEndpoint: 'https://buttondown.com/api/emails/embed-subscribe/devonh7195',
  ogImage: '/og-default.png',
  locale: 'en_US',
};
