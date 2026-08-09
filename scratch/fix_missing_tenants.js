const fs = require('fs');

const filesToFix = [
  'app/page.tsx',
  'app/driver-login/page.tsx',
  'app/(customer)/pickles/page.tsx',
  'app/(customer)/orders/detail/page.tsx',
  'app/(customer)/about/page.tsx'
];

filesToFix.forEach(filePath => {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    if (content.includes('tenantProfile?.') && !content.includes('const tenantProfile')) {
      // Find the main component function (e.g. export default function Home() { or function Page() {)
      const functionRegex = /export\s+default\s+function\s+\w+\s*\([^)]*\)\s*\{/;
      const match = content.match(functionRegex);
      
      if (match) {
        const replacement = match[0] + '\n  const tenantProfile = useTenantStore((state) => state.profile);';
        content = content.replace(match[0], replacement);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Fixed missing tenantProfile in ${filePath}`);
      } else {
        console.log(`Could not find function declaration in ${filePath}`);
      }
    }
  }
});
