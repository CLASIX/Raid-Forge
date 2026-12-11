import { RosterMember } from '../types';
import { parseRosterText } from './rosterImport';

/**
 * Turns whatever Google Sheets link you paste into a CSV download URL:
 *  - "Publish to web" links (…/d/e/…/pubhtml or ?output=csv) → output=csv
 *  - Normal share/edit links (…/d/<id>/edit#gid=123) → /export?format=csv&gid=123
 *    (the sheet must be shared as "Anyone with the link can view")
 */
export function toCsvUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (!/(^|\.)docs\.google\.com$/.test(url.hostname)) return null;

  const published = url.pathname.match(/^\/spreadsheets\/d\/e\/([^/]+)/);
  if (published) {
    const gid = url.searchParams.get('gid');
    return `https://docs.google.com/spreadsheets/d/e/${published[1]}/pub?output=csv${gid ? `&gid=${gid}` : ''}`;
  }

  const normal = url.pathname.match(/^\/spreadsheets\/d\/([^/]+)/);
  if (normal) {
    const gid = url.hash.match(/gid=(\d+)/)?.[1] ?? url.searchParams.get('gid');
    return `https://docs.google.com/spreadsheets/d/${normal[1]}/export?format=csv${gid ? `&gid=${gid}` : ''}`;
  }
  return null;
}

export async function fetchRosterFromSheet(input: string): Promise<RosterMember[]> {
  const csvUrl = toCsvUrl(input);
  if (!csvUrl) throw new Error('That doesn’t look like a Google Sheets link.');

  let response: Response;
  try {
    // Unique query param so no browser/CDN cache can hand back an old copy.
    response = await fetch(`${csvUrl}&_=${Date.now()}`, { cache: 'no-store' });
  } catch {
    throw new Error('Couldn’t reach the sheet. In Google Sheets use File → Share → Publish to web (CSV), then paste that link.');
  }
  if (!response.ok) {
    throw new Error(`Google returned ${response.status}. Make sure the sheet is published to the web or shared as “Anyone with the link”.`);
  }
  const text = await response.text();
  if (/^\s*<(!doctype|html)/i.test(text)) {
    throw new Error('Google sent a sign-in page instead of data. Publish the sheet to the web (File → Share → Publish to web).');
  }
  const members = parseRosterText(text);
  if (members.length === 0) throw new Error('The sheet loaded but no roster rows were found.');
  return members;
}
