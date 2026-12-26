import * as fs from 'node:fs';
const content = fs.readFileSync('src/app/matching/page.tsx', 'utf8');
let braceCount = 0;
let inString = false;
let stringChar = '';
let inTemplate = false;

for (let i = 0; i < content.length; i++) {
  const char = content[i];
  
  if (!inString && !inTemplate) {
    if (char === '{') braceCount++;
    else if (char === '}') braceCount--;
    else if (char === '`') inTemplate = true;
    else if ((char === '\'' || char === '"')) {
      inString = true;
      stringChar = char;
    }
  } else if (inTemplate) {
    if (char === '`' && content[i-1] !== '\\') inTemplate = false;
    else if (content[i] === '$' && content[i+1] === '{') braceCount++;
    else if (char === '}') braceCount--;
  } else if (inString) {
    if (char === stringChar && content[i-1] !== '\\') inString = false;
  }
  
  if (braceCount > 1) {
    console.log('Brace count > 1 at position', i, 'context:', content.substring(Math.max(0,i-40), i+40));
    console.log('---');
  }
}
console.log('Final brace count:', braceCount);