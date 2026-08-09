const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in environment");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const tables = [
  'users',
  'drivers',
  'products',
  'feature_flags',
  'campaigns',
  'promotions',
  'orders',
  'order_items',
  'promotion_reservations',
  'notifications',
  'audit_logs',
  'business_profile'
];

async function backup() {
  console.log('Starting Database Backup...');
  const backupData = {};
  
  for (const table of tables) {
    console.log(`Fetching data for ${table}...`);
    const { data, error } = await supabase.from(table).select('*');
    if (error) {
      console.error(`Error fetching ${table}:`, error.message);
      if (error.message.includes('relation') && error.message.includes('does not exist')) {
         console.log(`Table ${table} does not exist, skipping.`);
         continue;
      }
    } else {
      backupData[table] = data;
      console.log(`Successfully backed up ${data.length} rows from ${table}`);
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup_${timestamp}.json`;
  const filePath = path.join(__dirname, 'backups', filename);

  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));
  console.log(`\nBackup saved successfully to scratch/backups/${filename}`);
}

backup().catch(console.error);
