const fs = require('fs');
let content = fs.readFileSync('components/CustomerHeader.tsx', 'utf8');

content = content.replace(
  'header className="sticky top-0 z-50 bg-white border-b border-zinc-200"',
  'header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200/50"'
);

fs.writeFileSync('components/CustomerHeader.tsx', content, 'utf8');
console.log('CustomerHeader polished');
