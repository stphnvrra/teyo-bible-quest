/** Original reflections inspired by the references, not Bible quotations. */
export type DevotionalMessage = {
  id: string;
  message: string;
  reference: string;
  theme: string;
  kind: 'reflection' | 'quotation';
};

const reflections = [
  ['glory', 'Glory to God!', 'Romans 11:36', 'Praise'],
  ['hallelujah', 'Hallelujah!', 'Psalm 150:6', 'Praise'],
  ['lamb', 'Jesus is the Lamb of God.', 'John 1:29', 'Jesus'],
  ['goodness', 'God is good.', 'Psalm 100:5', 'Goodness'],
  ['praise', 'Praise the Lord!', 'Psalm 150:1', 'Praise'],
  ['refuge', 'God is our refuge.', 'Psalm 46:1', 'Strength'],
  ['wisdom', 'God gives wisdom.', 'James 1:5', 'Wisdom'],
  ['faith-hope', 'Hope grows in faith.', 'Romans 15:13', 'Hope'],
  ['renewal', 'The Lord renews our strength.', 'Isaiah 40:31', 'Strength'],
  ['guidance', "God's Word guides our steps.", 'Psalm 119:105', 'Guidance'],
  ['light', 'Jesus is the light of the world.', 'John 8:12', 'Jesus'],
  ['mercy', "God's mercy is new each morning.", 'Lamentations 3:23', 'Grace'],
  ['thanks', 'Give thanks to the Lord.', 'Psalm 136:1', 'Gratitude'],
  ['shepherd', 'The Lord is my shepherd.', 'Psalm 23:1', 'Trust'],
  ['prayer', 'Pray with thanksgiving.', 'Philippians 4:6', 'Prayer'],
  ['near', 'God is near to the brokenhearted.', 'Psalm 34:18', 'Hope'],
  ['walk', 'Walk by faith.', '2 Corinthians 5:7', 'Faith'],
  ['love', 'Love one another.', 'John 13:34', 'Love'],
  ['rejoice', 'Rejoice in hope.', 'Romans 12:12', 'Hope'],
  ['strong', 'Be strong in the Lord.', 'Ephesians 6:10', 'Strength'],
  ['peace', 'Jesus gives peace.', 'John 14:27', 'Peace'],
  ['grace', 'We are saved by grace.', 'Ephesians 2:8', 'Grace'],
  ['trust', 'Trust the Lord with your heart.', 'Proverbs 3:5', 'Trust'],
  ['kindness', 'Be kind to one another.', 'Ephesians 4:32', 'Love'],
  ['listen', 'Be ready to listen.', 'James 1:19', 'Wisdom'],
  ['joy', 'The Lord is our joy.', 'Nehemiah 8:10', 'Joy'],
  ['comfort', 'God comforts us.', '2 Corinthians 1:3', 'Peace'],
  ['seek', 'Seek the Lord.', 'Psalm 27:8', 'Prayer'],
  ['rest', 'Jesus invites us to rest.', 'Matthew 11:28', 'Peace'],
  ['creation', 'Creation tells of God’s glory.', 'Psalm 19:1', 'Praise'],
  ['fruit', 'Love is a fruit of the Spirit.', 'Galatians 5:22', 'Love'],
  ['courage', 'The Lord is with you.', 'Joshua 1:9', 'Strength'],
  ['hope', 'God gives a future and a hope.', 'Jeremiah 29:11', 'Hope'],
  ['gentle', 'A gentle answer brings calm.', 'Proverbs 15:1', 'Wisdom'],
  ['light-path', 'The Lord is our light.', 'Psalm 27:1', 'Guidance'],
  ['grateful', 'Give thanks in every circumstance.', '1 Thessalonians 5:18', 'Gratitude'],
] as const;

export const devotionalMessages: readonly DevotionalMessage[] = reflections.map(
  ([id, message, reference, theme]) => ({ id, message, reference, theme, kind: 'reflection' }),
);

/** Pass the previous index to avoid repeating a reflection in consecutive episodes. */
export function selectDevotionalIndex(previous: number | null, random: () => number = Math.random) {
  const length = devotionalMessages.length;
  if (length <= 1) return 0;
  const exclude = previous !== null && previous >= 0 && previous < length;
  const index = Math.min(length - (exclude ? 2 : 1), Math.max(0, Math.floor(random() * (length - (exclude ? 1 : 0)))));
  return exclude && index >= previous ? index + 1 : index;
}
