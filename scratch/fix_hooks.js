const fs = require('fs');
let content = fs.readFileSync('hooks/useRealtime.ts', 'utf8');
if (!content.includes('"use client"') && !content.includes("'use client'")) {
  content = '"use client";\n' + content;
  fs.writeFileSync('hooks/useRealtime.ts', content, 'utf8');
  console.log('Added use client to hooks/useRealtime.ts');
}
