const fs = require('fs');

const genericSkeleton = `
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-4 mt-8">
        <div className="animate-pulse bg-zinc-200/80 h-32 w-full rounded-2xl"></div>
        <div className="animate-pulse bg-zinc-200/80 h-16 w-full rounded-2xl"></div>
        <div className="animate-pulse bg-zinc-200/80 h-64 w-full rounded-2xl"></div>
      </div>
`;

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const regex = /<div className="w-10 h-10 border-4 border-[^"]+ border-t-transparent rounded-full animate-spin"><\/div>/g;
  
  if (content.match(regex)) {
    content = content.replace(regex, genericSkeleton);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Replaced loader in ${filePath}`);
  }
}

replaceInFile('app/(customer)/orders/detail/page.tsx');
replaceInFile('app/(customer)/orders/success/page.tsx');
replaceInFile('app/(customer)/orders/track/page.tsx');
replaceInFile('app/(delivery)/driver/page.tsx');
replaceInFile('app/(admin)/admin/coupons/page.tsx');
replaceInFile('app/(customer)/pickles/detail/page.tsx');
