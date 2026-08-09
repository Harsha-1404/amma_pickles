require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  const { data: products, error } = await supabase.from('products').select('id, images');
  if (error) {
    console.error('Error fetching products:', error);
    return;
  }
  
  for (const product of products) {
    if (product.images && product.images.length > 0) {
      const updatedImages = product.images.map(url => {
        if (url.includes('unsplash.com')) {
          return url.replace(/w=\d+/, 'w=1200').replace(/q=\d+/, 'q=90');
        }
        return url;
      });
      
      const { error: updateError } = await supabase
        .from('products')
        .update({ images: updatedImages })
        .eq('id', product.id);
        
      if (updateError) {
        console.error('Failed to update product', product.id, updateError);
      } else {
        console.log('Updated product', product.id);
      }
    }
  }
  console.log('Done');
}

run();
