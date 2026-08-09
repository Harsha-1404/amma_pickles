const fs = require('fs');

let content = fs.readFileSync('app/(customer)/pickles/page.tsx', 'utf8');

// Ensure import for EmptyState
if (!content.includes('EmptyState')) {
  content = content.replace('import { Search', 'import { EmptyState } from "@/components/ui/EmptyState";\nimport { Search');
}

// Ensure PackageOpen icon is imported
if (!content.includes('PackageOpen')) {
  content = content.replace('import { Search, ShoppingBag }', 'import { Search, ShoppingBag, PackageOpen }');
}

// Replace the empty state text
const emptyStateStr = `<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full">
                <EmptyState icon={PackageOpen} title="No products found" description="We couldn't find any products matching your search criteria. Try a different term." />
              </motion.div>`;

content = content.replace(
  /<motion\.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-zinc-500 py-8 col-span-full text-center">\s*No pickles found matching your search\.\s*<\/motion\.div>/g,
  emptyStateStr
);

fs.writeFileSync('app/(customer)/pickles/page.tsx', content, 'utf8');
console.log('Done pickles page');
