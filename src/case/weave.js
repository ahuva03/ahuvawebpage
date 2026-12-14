// Spread m blocks evenly between n media, in place: block j goes after media #round((j+1)·n/(m+1)).
export function weave(media, blocks) {
  const n = media.length, m = blocks.length;
  for (let j = m - 1; j >= 0; j--) media.splice(Math.round((j + 1) * n / (m + 1)), 0, blocks[j]);
  return media;
}
