import * as fs from 'node:fs';
const content = fs.readFileSync('src/app/matching/page.tsx', 'utf8');
let braceCount = 0;
let parenCount = 0;
let bracketCount = 0;
let inString = false;
let stringChar = '';
let inTemplate = false;

for (let i = 0; i < content.length; i++) {
  const char = content[i];
  
  if (!inString && !inTemplate) {
    if (char === '{') braceCount++;
    else if (char === '}') braceCount--;
    else if (char === '(') parenCount++;
    else if (char === ')') parenCount--;
    else if (char === '[') bracketCount++;
    else if (char === ']') bracketCount--;
    else if (char === '`' && !inString) inTemplate = true;
    else if ((char === '\'' || char === '"') && !inTemplate) {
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
  
  if (braceCount < 0) {
    console.log('Negative brace count at position', i, 'context:', content.substring(Math.max(0,i-20), i+20));
    break;
  }
  if (parenCount < 0) {
    console.log('Negative paren count at position', i, 'context:', content.substring(Math.max(0,i-20), i+20));
    break;
  }
  if (bracketCount < 0) {
    console.log('Negative bracket count at position', i, 'context:', content.substring(Math.max(0,i-20), i+20));
    break;
  }
}
console.log('Final counts - braces:', braceCount, 'parens:', parenCount, 'brackets:', bracketCount);