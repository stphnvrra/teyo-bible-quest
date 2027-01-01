/** Short devotional lines, not quotations from a Bible translation. */
export const devotionalMessages = {
  praise: 'Glory to God!',
  celebration: 'Hallelujah!',
  lamb: 'Jesus is the Lamb of God.',
  grace: 'God’s grace is abundant.',
  learning: 'Growing in Scripture.',
  goodness: 'The Lord is good.',
} as const;

export type DevotionalMessage = keyof typeof devotionalMessages;
