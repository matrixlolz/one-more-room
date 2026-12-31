// Settings: the one place that knows where this house lives on GitHub.
export const REPO = 'matrixlolz/one-more-room';
export const BRANCH = 'main';
export const REPO_URL = `https://github.com/${REPO}`;
export const SITE_URL = 'https://matrixlolz.github.io/one-more-room/';

/** GitHub's own "new file" page, filled in. It makes a copy and a pull request for you. */
export const newFileUrl = (path, text) =>
  `${REPO_URL}/new/${BRANCH}?filename=${encodeURIComponent(path)}&value=${encodeURIComponent(text)}`;

/** A room packed into a link, so that anybody can try it before it is in the house. */
export function packRoom(text) {
  const bytes = new TextEncoder().encode(text);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function unpackRoom(packed) {
  const bytes = atob(packed.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bytes, (letter) => letter.charCodeAt(0)));
}
