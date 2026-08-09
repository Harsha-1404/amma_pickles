const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else if (dirPath.endsWith('.tsx')) {
      callback(path.join(dir, f));
    }
  });
}

function polishFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  // 1. Buttons: add transition-all active:scale-95
  // We look for button classes. We must be careful not to duplicate.
  content = content.replace(/<button([^>]*?)className="([^"]+)"/g, (match, before, classes) => {
    let newClasses = classes;
    if (!newClasses.includes('active:scale-95')) {
      newClasses += ' transition-all active:scale-95';
    }
    return `<button${before}className="${newClasses}"`;
  });

  // Also Link tags that look like buttons
  content = content.replace(/<Link([^>]*?)className="([^"]*?bg-brand[^"]*?)"/g, (match, before, classes) => {
    let newClasses = classes;
    if (!newClasses.includes('active:scale-95')) {
      newClasses += ' transition-all active:scale-95 hover:brightness-105';
    }
    return `<Link${before}className="${newClasses}"`;
  });
  
  content = content.replace(/<Link([^>]*?)className="([^"]*?bg-zinc-900[^"]*?)"/g, (match, before, classes) => {
    let newClasses = classes;
    if (!newClasses.includes('active:scale-95')) {
      newClasses += ' transition-all active:scale-95 hover:bg-zinc-800';
    }
    return `<Link${before}className="${newClasses}"`;
  });

  // 2. Inputs: focus states
  content = content.replace(/<input([^>]*?)className="([^"]+)"/g, (match, before, classes) => {
    let newClasses = classes;
    if (!newClasses.includes('focus:ring-2') && !newClasses.includes('type="checkbox"')) {
      newClasses = newClasses.replace('focus:border-brand', 'focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all');
      newClasses = newClasses.replace('focus:border-zinc-400', 'focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all');
    }
    return `<input${before}className="${newClasses}"`;
  });

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Polished ${filePath}`);
  }
}

walkDir('app', polishFile);
walkDir('components', polishFile);
console.log("Global Polish Complete!");
