// Strip order: [media 1] [text 1] [media 2, 3] [text 2] [media 4 … N] [text 3]. Empty texts and missing media drop out.
export const weave = (media, [t1, t2, t3]) => [media[0], t1, ...media.slice(1, 3), t2, ...media.slice(3), t3].filter(Boolean);
