const fs = require('fs');

let content = fs.readFileSync('app/(admin)/admin/settings/page.tsx', 'utf8');

// 1. Add state variables
content = content.replace(
  'const [address, setAddress] = useState("");',
  'const [address, setAddress] = useState("");\n  const [themeColor, setThemeColor] = useState("#CCFF00");\n  const [slug, setSlug] = useState("");'
);

// 2. Populate from profile
content = content.replace(
  'setAddress(profile.address || "");',
  'setAddress(profile.address || "");\n      setThemeColor(profile.theme_color || "#CCFF00");\n      setSlug(profile.slug || "");'
);

// 3. Add to updatedData
content = content.replace(
  'logo_url: finalLogoUrl',
  'logo_url: finalLogoUrl,\n        theme_color: themeColor,\n        slug: slug'
);

// 4. Add UI inputs
const uiInputs = `
            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Store Domain (Slug)</label>
              <input 
                type="text" 
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Brand Theme Color</label>
              <div className="flex items-center gap-3">
                <div 
                  className="w-12 h-12 rounded-xl border border-zinc-200 overflow-hidden shrink-0 shadow-sm"
                  style={{ backgroundColor: themeColor }}
                >
                  <input 
                    type="color" 
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="w-full h-full opacity-0 cursor-pointer" 
                  />
                </div>
                <input 
                  type="text" 
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900 uppercase" 
                />
              </div>
            </div>
`;

content = content.replace(
  '<div className="grid grid-cols-1 md:grid-cols-2 gap-6">',
  '<div className="grid grid-cols-1 md:grid-cols-2 gap-6">\n' + uiInputs
);

fs.writeFileSync('app/(admin)/admin/settings/page.tsx', content, 'utf8');
console.log('Admin settings updated successfully!');
