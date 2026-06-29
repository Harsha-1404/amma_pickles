const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ialpgpqpdpcoqlkdbhdq.supabase.co';
const supabaseKey = 'sb_publishable_BNqMYwaG-nA0u1UDjsKL7g_zx8oMClC';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), customer:users(name, phone)');

  if (error) {
    console.error('Fetch Error:', error);
  } else {
    console.log('Success orders fetched:', data?.length);
  }
}
test();
