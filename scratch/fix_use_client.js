const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory && !['node_modules', '.next', '.git'].includes(f)) {
      walkDir(dirPath, callback);
    } else if (!isDirectory && (dirPath.endsWith('.tsx') || dirPath.endsWith('.ts'))) {
      callback(dirPath);
    }
  });
}

const root1 = path.join(__dirname, '..', 'app');
const root2 = path.join(__dirname, '..', 'components');

[root1, root2].forEach(r => walkDir(r, (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('"use client"') || content.includes("'use client'")) {
    let original = content;
    // Remove all instances of "use client"
    content = content.replace(/"use client";?\r?\n?/g, '');
    content = content.replace(/'use client';?\r?\n?/g, '');
    // Prepend it exactly once at the top
    content = '"use client";\n' + content.trimStart();
    
    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Fixed use client: ${filePath}`);
    }
  }
}));
