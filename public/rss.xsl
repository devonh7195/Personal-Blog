<?xml version="1.0" encoding="utf-8"?>
<xsl:stylesheet
  version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
>
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes" />
  <xsl:template match="/">
    <html xmlns="http://www.w3.org/1999/xhtml" lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title><xsl:value-of select="/rss/channel/title" /> — RSS Feed</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=JetBrains+Mono:wght@400;500&amp;family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600&amp;display=swap"
        />
        <style>
          :root {
            --bg-paper: #faf9f6;
            --bg-surface: #ffffff;
            --ink: #141413;
            --ink-body: #2d2e2d;
            --ink-muted: #5b646d;
            --accent: #1d4e6f;
            --accent-hover: #143a54;
            --accent-tint: rgba(29, 78, 111, 0.08);
            --border: #e5e2da;
            --border-strong: #d3cfc5;
          }
          *, *::before, *::after { box-sizing: border-box; }
          body {
            margin: 0;
            background: var(--bg-paper);
            color: var(--ink);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            line-height: 1.65;
            -webkit-font-smoothing: antialiased;
          }
          a { color: inherit; }
          .wrap {
            max-width: 760px;
            margin: 0 auto;
            padding: 2rem clamp(1.25rem, 4vw, 2rem) 4rem;
          }
          .top-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-bottom: 1.35rem;
            border-bottom: 1px solid var(--border);
            margin-bottom: 2.25rem;
          }
          .brand {
            font-family: 'Newsreader', Georgia, serif;
            font-size: 1.25rem;
            font-weight: 500;
            text-decoration: none;
            letter-spacing: -0.02em;
          }
          .brand:hover, .back:hover { color: var(--accent); }
          .back {
            font-size: 0.9rem;
            color: var(--ink-muted);
            text-decoration: none;
          }
          .callout {
            background: var(--bg-surface);
            border: 1px solid var(--border-strong);
            border-radius: 10px;
            padding: 1.4rem 1.6rem;
            margin-bottom: 2.5rem;
            box-shadow: 0 1px 2px rgba(20, 20, 19, 0.04), 0 8px 24px -12px rgba(20, 20, 19, 0.07);
          }
          .eyebrow {
            margin: 0 0 0.45rem;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 0.72rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--accent);
          }
          h1 {
            margin: 0 0 0.55rem;
            font-family: 'Newsreader', Georgia, serif;
            font-size: clamp(1.75rem, 3.8vw, 2.25rem);
            font-weight: 500;
            letter-spacing: -0.022em;
            line-height: 1.18;
          }
          .callout p {
            margin: 0 0 1rem;
            font-size: 0.95rem;
            color: var(--ink-body);
          }
          .feed-bar {
            display: flex;
            align-items: center;
            gap: 0.6rem;
            flex-wrap: wrap;
          }
          .feed-url {
            flex: 1 1 240px;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 0.82rem;
            color: var(--ink);
            background: var(--bg-paper);
            border: 1px solid var(--border-strong);
            border-radius: 4px;
            padding: 0.58rem 0.8rem;
            overflow-x: auto;
            white-space: nowrap;
          }
          .copy-btn {
            appearance: none;
            border: 1px solid var(--accent);
            background: var(--accent);
            color: var(--bg-paper);
            font-family: 'Inter', sans-serif;
            font-size: 0.85rem;
            font-weight: 500;
            padding: 0.6rem 1rem;
            border-radius: 4px;
            cursor: pointer;
          }
          .copy-btn:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
          .section-label {
            margin: 0 0 0.85rem;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 0.78rem;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--ink-muted);
          }
          .list {
            list-style: none;
            margin: 0;
            padding: 0;
          }
          .item {
            border-top: 1px solid var(--border);
          }
          .item:last-child {
            border-bottom: 1px solid var(--border);
          }
          .item-link {
            display: block;
            padding: 1.35rem 0;
            text-decoration: none;
          }
          .item-link:hover .item-title { color: var(--accent); }
          .meta {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 0.5rem;
            margin-bottom: 0.4rem;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 0.76rem;
            color: var(--ink-muted);
          }
          .tag {
            font-family: 'Inter', sans-serif;
            font-size: 0.72rem;
            font-weight: 500;
            color: var(--accent);
            background: var(--accent-tint);
            padding: 0.14rem 0.52rem;
            border-radius: 999px;
          }
          .item-title {
            margin: 0 0 0.35rem;
            font-family: 'Newsreader', Georgia, serif;
            font-size: 1.35rem;
            font-weight: 500;
            line-height: 1.25;
            letter-spacing: -0.015em;
            color: var(--ink);
          }
          .item-desc {
            margin: 0;
            font-size: 0.94rem;
            color: var(--ink-muted);
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <header class="top-bar">
            <a class="brand" href="/">
              <xsl:value-of select="/rss/channel/title" />
            </a>
            <a class="back" href="/">← Back to site</a>
          </header>

          <section class="callout">
            <p class="eyebrow">RSS Feed</p>
            <h1>Follow via your feed reader</h1>
            <p>
              This is an RSS feed. Copy the URL below and paste it into any feed reader
              (like Feedly, Reeder, or NetNewsWire) to automatically receive new notes without
              giving your email address.
            </p>
            <div class="feed-bar">
              <code class="feed-url" id="rss-feed-url"><xsl:value-of select="/rss/channel/link" /><xsl:if test="substring(/rss/channel/link, string-length(/rss/channel/link)) != '/'">/</xsl:if>rss.xml</code>
              <button type="button" class="copy-btn" id="copy-rss-btn">Copy feed URL</button>
            </div>
          </section>

          <p class="section-label">Latest notes</p>
          <ol class="list">
            <xsl:for-each select="/rss/channel/item">
              <li class="item">
                <a class="item-link" href="{link}">
                  <div class="meta">
                    <span><xsl:value-of select="substring(pubDate, 1, 16)" /></span>
                    <xsl:if test="category[1]">
                      <span>·</span>
                      <span class="tag"><xsl:value-of select="category[1]" /></span>
                    </xsl:if>
                  </div>
                  <h2 class="item-title"><xsl:value-of select="title" /></h2>
                  <p class="item-desc"><xsl:value-of select="description" /></p>
                </a>
              </li>
            </xsl:for-each>
          </ol>
        </div>

        <script>
          (function () {
            var btn = document.getElementById('copy-rss-btn');
            var urlEl = document.getElementById('rss-feed-url');
            if (!btn || !urlEl) return;
            btn.addEventListener('click', function () {
              var text = (urlEl.textContent || window.location.href).trim();
              if (navigator.clipboard) {
                navigator.clipboard.writeText(text);
              }
              btn.textContent = 'Copied';
              setTimeout(function () { btn.textContent = 'Copy feed URL'; }, 2000);
            });
          })();
        </script>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
