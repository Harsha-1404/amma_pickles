const fs = require('fs');
let content = fs.readFileSync('lib/db.ts', 'utf8');

const tables = ['products', 'orders', 'promotions', 'campaigns', 'notifications', 'drivers'];

// We only append eq() for select, update, and delete. 
// For insert, .eq() causes errors in supabase, we must inject business_id into the payload.

tables.forEach(table => {
  const regex = new RegExp(`\\.from\\(['"]${table}['"]\\)\\s*\\.(select|update|delete)\\([^)]*\\)`, 'g');
  content = content.replace(regex, (match) => {
    return match + ".eq('business_id', getTenantId())";
  });
});

fs.writeFileSync('lib/db.ts', content);
console.log('Done');
