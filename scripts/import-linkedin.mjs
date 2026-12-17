#!/usr/bin/env node
/**
 * Zero-dependency LinkedIn Shares.csv -> Astro Markdown draft importer.
 *
 * Usage:
 *   node scripts/import-linkedin.mjs [path/to/Shares.csv] [options]
 *
 * Options:
 *   --out <dir>         Output directory (default: src/content/writing)
 *   --years <number>    Include posts from the last N years (default: 2)
 *   --min-words <num>   Minimum word count (exclusive, default: 50 -> > 50 words)
 *   --dry-run           Preview matching posts without writing files
 *   --overwrite         Overwrite existing draft files with the same filename
 *   --help              Show usage information
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function printHelp() {
  console.log(`Usage: node scripts/import-linkedin.mjs [path/to/Shares.csv] [options]

Converts LinkedIn Shares.csv posts longer than 50 words from the last 2 years
into Astro Markdown drafts (draft: true) inside src/content/writing/.

Options:
  --out <dir>         Output directory (default: src/content/writing)
  --years <number>    Lookback window in years (default: 2)
  --min-words <num>   Posts must exceed this word count (default: 50)
  --dry-run           Print what would be imported without writing files
  --overwrite         Overwrite existing files if they already exist
  --help              Show this help message
`);
}

function parseArgs(argv) {
  const options = {
    input: 'Shares.csv',
    outDir: path.join('src', 'content', 'writing'),
    years: 2,
    minWords: 50,
    dryRun: false,
    overwrite: false,
    help: false,
  };

  let positionalSet = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--overwrite') {
      options.overwrite = true;
    } else if (arg === '--out' && argv[i + 1]) {
      options.outDir = argv[++i];
    } else if (arg === '--years' && argv[i + 1]) {
      options.years = Number(argv[++i]);
    } else if (arg === '--min-words' && argv[i + 1]) {
      options.minWords = Number(argv[++i]);
    } else if (!arg.startsWith('-') && !positionalSet) {
      options.input = arg;
      positionalSet = true;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  if (!Number.isFinite(options.years) || options.years <= 0) {
    throw new Error('--years must be a positive number.');
  }
  if (!Number.isFinite(options.minWords) || options.minWords < 0) {
    throw new Error('--min-words must be a non-negative number.');
  }

  return options;
}

/**
 * Full RFC 4180 CSV parser supporting multiline quoted fields and escaped quotes ("").
 */
function parseCsv(text) {
  const cleanText = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const char = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (next === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r') {
      if (next === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

/**
 * LinkedIn's Shares.csv export wraps each line inside ShareCommentary with extra
 * escaped quotes (""\n""""\n""), which become stray leading/trailing " characters
 * after standard CSV decoding. This normalizes those line artifacts cleanly.
 */
function cleanLinkedInCommentary(raw) {
  if (!raw) return '';

  let text = raw.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  const lines = text.split('\n');

  const hasLinkedInQuotingArtifact =
    lines.length > 1 &&
    lines.some((line) => line.trim() === '""') &&
    (lines[0].trimEnd().endsWith('"') || lines[lines.length - 1].trimStart().startsWith('"'));

  const cleanedLines = lines.map((rawLine, index) => {
    let line = rawLine;

    if (hasLinkedInQuotingArtifact) {
      if (line.trim() === '""') {
        return '';
      }
      if (index > 0 && line.startsWith('"')) {
        line = line.slice(1);
      }
      if (index < lines.length - 1 && line.endsWith('"')) {
        line = line.slice(0, -1);
      }
    }

    // Convert LinkedIn unicode bullets into standard Markdown list syntax
    line = line.replace(/^\s*[•▪◦]\s+/, '- ');

    return line.replace(/[ \t]+$/g, '');
  });

  text = cleanedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return text;
}

/**
 * Extracts readable tags from #Hashtags and removes pure-hashtag trailing lines from body.
 */
function extractTagsAndBody(text) {
  const hashtagMatches = text.match(/#[A-Za-z][A-Za-z0-9_]{1,40}/g) ?? [];
  const seen = new Set();
  const tags = [];

  for (const rawTag of hashtagMatches) {
    const stripped = rawTag.slice(1);
    const readable = stripped
      .replace(/_/g, ' ')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .trim();

    const key = readable.toLowerCase();
    if (readable && !seen.has(key)) {
      seen.add(key);
      tags.push(readable);
    }
    if (tags.length >= 4) break;
  }

  // Strip trailing lines that consist solely of hashtags (since they move to frontmatter)
  const paragraphs = text.split(/\n{2,}/);
  while (
    paragraphs.length > 1 &&
    /^(?:#[A-Za-z0-9_]+\s*)+$/.test(paragraphs[paragraphs.length - 1].trim())
  ) {
    paragraphs.pop();
  }

  return {
    tags: tags.length > 0 ? tags : ['LinkedIn'],
    body: paragraphs.join('\n\n').trim(),
  };
}

function countWords(text) {
  const normalized = text
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/#[A-Za-z0-9_]+/g, ' ')
    .replace(/[^\p{L}\p{N}'’-]+/gu, ' ')
    .trim();

  if (!normalized) return 0;
  return normalized.split(/\s+/).filter(Boolean).length;
}

function parseLinkedInDate(value) {
  if (!value) return null;
  const trimmed = value.trim();
  // Format from LinkedIn export: "2026-11-04 16:12:34"
  const isoCandidate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed;

  const parsed = new Date(isoCandidate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function deriveTitle(body, fallbackDate) {
  const firstLine = body
    .split('\n')
    .map((line) => line.replace(/^[-*]\s+/, '').trim())
    .find((line) => line.length > 0 && !/^https?:\/\//.test(line));

  if (!firstLine) return `LinkedIn Note (${fallbackDate})`;

  // Prefer the first sentence if concise; otherwise truncate cleanly at a word boundary
  const sentenceMatch = firstLine.match(/^(.{12,90}?[.!?])(?:\s|$)/);
  let candidate = sentenceMatch ? sentenceMatch[1] : firstLine;
  candidate = candidate.replace(/[.]+$/, '').trim();

  if (candidate.length > 78) {
    candidate = candidate.slice(0, 78).replace(/\s+\S*$/, '').trim();
  }

  return candidate || `LinkedIn Note (${fallbackDate})`;
}

function deriveDescription(body, title) {
  const flat = body
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!flat) return title;
  if (flat.length <= 155) return flat;
  return `${flat.slice(0, 152).replace(/\s+\S*$/, '').trim()}…`;
}

function slugify(text) {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56)
    .replace(/-+$/, '');

  return slug || 'linkedin-draft';
}

function yamlString(value) {
  return JSON.stringify(String(value));
}

function buildMarkdown({ title, description, isoDate, tags, sourceUrl, sharedUrl, body }) {
  const frontmatterLines = [
    '---',
    `title: ${yamlString(title)}`,
    `description: ${yamlString(description)}`,
    `pubDate: ${isoDate}`,
    'tags:',
    ...tags.map((tag) => `  - ${yamlString(tag)}`),
    'draft: true',
  ];

  if (sourceUrl && /^https?:\/\//.test(sourceUrl)) {
    frontmatterLines.push(`sourceUrl: ${yamlString(sourceUrl)}`);
  }

  frontmatterLines.push('---', '');

  const sections = [body];
  if (sharedUrl && /^https?:\/\//.test(sharedUrl) && !body.includes(sharedUrl)) {
    sections.push(`*Originally shared link: [${sharedUrl}](${sharedUrl})*`);
  }

  return `${frontmatterLines.join('\n')}${sections.join('\n\n')}\n`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const inputPath = path.resolve(options.input);
  if (!fs.existsSync(inputPath)) {
    console.error(`Error: CSV file not found at ${inputPath}`);
    console.error('Pass the path to your LinkedIn Shares.csv export, e.g.:');
    console.error('  node scripts/import-linkedin.mjs ~/Downloads/Shares.csv');
    process.exitCode = 1;
    return;
  }

  const rawCsv = fs.readFileSync(inputPath, 'utf8');
  const rows = parseCsv(rawCsv);
  if (rows.length < 2) {
    console.log('No rows found in CSV.');
    return;
  }

  const headers = rows[0].map((h) => h.trim());
  const col = (name) => headers.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const dateIdx = col('Date');
  const linkIdx = col('ShareLink');
  const commentaryIdx = col('ShareCommentary');
  const sharedUrlIdx = col('SharedUrl');

  if (dateIdx === -1 || commentaryIdx === -1) {
    console.error(
      `Error: Expected LinkedIn Shares.csv columns "Date" and "ShareCommentary". Found: ${headers.join(', ')}`,
    );
    process.exitCode = 1;
    return;
  }

  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - options.years);

  const outDir = path.resolve(options.outDir);
  if (!options.dryRun) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const stats = {
    total: 0,
    skippedInvalidDate: 0,
    skippedTooOld: 0,
    skippedTooShort: 0,
    skippedExisting: 0,
    imported: 0,
  };

  const usedFilenames = new Set();

  for (let i = 1; i < rows.length; i += 1) {
    const record = rows[i];
    if (record.every((cell) => !cell || !cell.trim())) continue;
    stats.total += 1;

    const parsedDate = parseLinkedInDate(record[dateIdx]);
    if (!parsedDate) {
      stats.skippedInvalidDate += 1;
      continue;
    }

    if (parsedDate < cutoff) {
      stats.skippedTooOld += 1;
      continue;
    }

    const cleaned = cleanLinkedInCommentary(record[commentaryIdx] ?? '');
    const { tags, body } = extractTagsAndBody(cleaned);
    const wordCount = countWords(body);

    if (wordCount <= options.minWords) {
      stats.skippedTooShort += 1;
      continue;
    }

    const isoDate = parsedDate.toISOString().slice(0, 10);
    const title = deriveTitle(body, isoDate);
    const description = deriveDescription(body, title);
    const sourceUrl = linkIdx !== -1 ? (record[linkIdx] ?? '').trim() : '';
    const sharedUrl = sharedUrlIdx !== -1 ? (record[sharedUrlIdx] ?? '').trim() : '';

    const baseSlug = `${isoDate}-${slugify(title)}`;
    let filename = `${baseSlug}.md`;
    let suffix = 2;
    while (usedFilenames.has(filename)) {
      filename = `${baseSlug}-${suffix}.md`;
      suffix += 1;
    }
    usedFilenames.add(filename);

    const targetPath = path.join(outDir, filename);
    if (!options.overwrite && fs.existsSync(targetPath)) {
      stats.skippedExisting += 1;
      continue;
    }

    const markdown = buildMarkdown({
      title,
      description,
      isoDate,
      tags,
      sourceUrl,
      sharedUrl,
      body,
    });

    if (options.dryRun) {
      console.log(`[dry-run] ${filename} (${wordCount} words) — ${title}`);
    } else {
      fs.writeFileSync(targetPath, markdown, 'utf8');
      console.log(`Created draft: ${path.relative(process.cwd(), targetPath)} (${wordCount} words)`);
    }

    stats.imported += 1;
  }

  console.log('\nImport summary:');
  console.log(`  Scanned rows:        ${stats.total}`);
  console.log(`  Imported drafts:     ${stats.imported}`);
  console.log(`  Skipped (> ${options.years} yrs):   ${stats.skippedTooOld}`);
  console.log(`  Skipped (<= ${options.minWords} wds): ${stats.skippedTooShort}`);
  if (stats.skippedExisting > 0) {
    console.log(`  Skipped (existing):  ${stats.skippedExisting}`);
  }
  if (stats.skippedInvalidDate > 0) {
    console.log(`  Skipped (bad date):  ${stats.skippedInvalidDate}`);
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
