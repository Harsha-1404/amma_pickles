const fs = require('fs');
const files = ['components/admin/OrderDrawer.tsx', 'app/(customer)/orders/detail/page.tsx'];
const colors = {
  'yellow-100': '#fef9c3',
  'yellow-200': '#fef08a',
  'yellow-500': '#eab308',
  'yellow-700': '#a16207',
  'green-100': '#dcfce7',
  'green-200': '#bbf7d0',
  'green-700': '#15803d'
};

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  let original = content;
  
  Object.keys(colors).forEach(c => {
    const hex = colors[c];
    content = content.replace(new RegExp('text-' + c, 'g'), 'text-[' + hex + ']');
    content = content.replace(new RegExp('bg-' + c, 'g'), 'bg-[' + hex + ']');
    content = content.replace(new RegExp('border-' + c, 'g'), 'border-[' + hex + ']');
    content = content.replace(new RegExp('ring-' + c, 'g'), 'ring-[' + hex + ']');
    content = content.replace(new RegExp('print:text-' + c, 'g'), 'print:text-[' + hex + ']');
    content = content.replace(new RegExp('print:bg-' + c, 'g'), 'print:bg-[' + hex + ']');
    content = content.replace(new RegExp('print:border-' + c, 'g'), 'print:border-[' + hex + ']');
  });

  if (content !== original) {
    fs.writeFileSync(f, content);
    console.log('Updated ' + f);
  }
});
