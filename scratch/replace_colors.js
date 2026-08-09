const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory && !['node_modules', '.next', '.git'].includes(f)) {
      walkDir(dirPath, callback);
    } else if (!isDirectory && (dirPath.endsWith('.tsx') || dirPath.endsWith('.ts') || dirPath.endsWith('.css'))) {
      callback(path.join(dirPath));
    }
  });
}

function replaceColors() {
  const root = path.join(__dirname, '..');
  walkDir(root, (filePath) => {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Direct color replacements
    content = content.replace(/bg-\[#CCFF00\]/g, 'bg-brand');
    content = content.replace(/text-\[#CCFF00\]/g, 'text-brand');
    content = content.replace(/border-\[#CCFF00\]/g, 'border-brand');
    content = content.replace(/fill-\[#CCFF00\]/g, 'fill-brand');
    
    // Hover variants
    content = content.replace(/hover:bg-\[#bce600\]/g, 'hover:bg-brand/90');
    content = content.replace(/hover:bg-\[#bbf000\]/g, 'hover:bg-brand/90');
    content = content.replace(/hover:bg-\[#b3e600\]/g, 'hover:bg-brand/90');

    // Shadows
    content = content.replace(/shadow-\[0_0_50px_rgba\(204,255,0,0\.4\)\]/g, 'shadow-[0_0_50px_color-mix(in_srgb,var(--color-brand)_40%,transparent)]');
    content = content.replace(/shadow-\[0_0_15px_rgba\(204,255,0,0\.3\)\]/g, 'shadow-[0_0_15px_color-mix(in_srgb,var(--color-brand)_30%,transparent)]');
    content = content.replace(/shadow-\[0_10px_40px_rgba\(204,255,0,0\.6\)\]/g, 'shadow-[0_10px_40px_color-mix(in_srgb,var(--color-brand)_60%,transparent)]');

    // Any loose #CCFF00 string literals
    content = content.replace(/['"]#CCFF00['"]/g, "'var(--color-brand)'");

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated: ${filePath}`);
    }
  });
}

replaceColors();
