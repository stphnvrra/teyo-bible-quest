import * as crypto from 'node:crypto';

// Generate UUIDs for all questions
const files = [
  'old-testament.json',
  'new-testament.json', 
  'characters.json',
  'events.json',
  'verses.json',
  'parables.json'
];

const counts = {
  'old-testament.json': 10,
  'new-testament.json': 12,
  'characters.json': 12,
  'events.json': 12,
  'verses.json': 11,
  'parables.json': 7
};

for (const file of files) {
  console.log(`\n// ${file} - ${counts[file]} UUIDs`);
  for (let i = 0; i < counts[file]; i++) {
    console.log(crypto.randomUUID());
  }
}