const day = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});

export const formatDate = (iso: string) => day.format(new Date(iso));

const list = new Intl.ListFormat('en-GB', { type: 'conjunction' });
export const formatList = (items: string[]) => list.format(items);

export const shortUrl = (url: string) => url.replace(/^https:\/\/(www\.)?|\/$/g, '');

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
