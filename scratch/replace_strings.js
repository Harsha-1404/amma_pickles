const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory && !['node_modules', '.next', '.git'].includes(f)) {
      walkDir(dirPath, callback);
    } else if (!isDirectory && (dirPath.endsWith('.tsx') || dirPath.endsWith('.ts'))) {
      callback(path.join(dirPath));
    }
  });
}

function replaceHardcodedStrings() {
  const root = path.join(__dirname, '..');
  walkDir(root, (filePath) => {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // React JSX text: >Amma Pickles<
    content = content.replace(/>Amma Pickles</g, '>{tenantProfile?.name || "Store"}<');
    
    // React JSX attribute or string literal: "Amma Pickles"
    content = content.replace(/['"]Amma Pickles['"]/g, 'tenantProfile?.name || "Store"');
    
    // AMMA PICKLES (like in page.tsx)
    content = content.replace(/['"]AMMA PICKLES['"]/g, '(tenantProfile?.name || "STORE").toUpperCase()');
    
    // Email domain replacements (ammapickles.com / ammapickles.test)
    content = content.replace(/@ammapickles\.com/g, '@${tenantProfile?.slug || "store"}.com');
    content = content.replace(/@ammapickles\.test/g, '@${tenantProfile?.slug || "store"}.test');
    
    // We also have support@ammapickles.com and hello@ammapickles.com
    content = content.replace(/hello@ammapickles\.com/g, 'hello@${tenantProfile?.slug || "store"}.com');
    content = content.replace(/support@ammapickles\.com/g, 'support@${tenantProfile?.slug || "store"}.com');

    // "driver@ammapickles.com" in strings (requires backticks if it has variables)
    // Actually the above replace might break if inside a normal string that isn't a template literal.
    // Let's manually fix those if there are compile errors.

    if (content !== original) {
      // Ensure useTenantStore is imported if we are using tenantProfile
      if (content.includes('tenantProfile') && !content.includes('useTenantStore')) {
        content = `import { useTenantStore } from "@/lib/tenant-store";\n` + content;
      }
      
      // Ensure tenantProfile is extracted in the component body
      // This is a bit tricky with AST, so we might need manual fixes for `const tenantProfile = ...`
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated: ${filePath}`);
    }
  });
}

replaceHardcodedStrings();
