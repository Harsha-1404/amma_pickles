const fs = require('fs');
const files = ['components/admin/OrderDrawer.tsx', 'app/(customer)/orders/detail/page.tsx'];
files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const invoiceId = f.includes('admin') ? 'id="admin-invoice-content"' : 'id="invoice-content"';
  const invoiceStr = content.substring(content.indexOf(invoiceId));
  const matches = invoiceStr.match(/(text|bg|border|ring|shadow)-[a-z]+-[0-9]+/g);
  if (matches) {
    const unique = [...new Set(matches)];
    console.log('Unreplaced colors in', f, ':', unique);
  } else {
    console.log('No unreplaced colors found in', f);
  }
});
