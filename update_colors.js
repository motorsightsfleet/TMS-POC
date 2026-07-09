const fs = require('fs');

let content = fs.readFileSync('src/components/UserKpiActivity.tsx', 'utf8');

// The replacements we want to establish
const replacements = [
  // text colors
  [/text-slate-100/g, 'text-slate-900'],
  [/text-slate-200/g, 'text-slate-800'],
  [/text-slate-300/g, 'text-slate-700'],
  [/text-slate-400/g, 'text-slate-500'],
  // bg colors
  [/bg-slate-950/g, 'bg-slate-50'],
  [/bg-slate-800/g, 'bg-white'],
  [/bg-slate-700/g, 'bg-slate-100'],
  // border colors
  [/border-slate-800/g, 'border-slate-200'],
  [/border-slate-700/g, 'border-slate-300'],
  // specific categories
  [/bg-emerald-500\/15 text-emerald-400 border border-emerald-500\/20/g, 'bg-emerald-50 text-emerald-700 border border-emerald-200'],
  [/bg-emerald-500\/10/g, 'bg-emerald-50'],
  [/text-emerald-400/g, 'text-emerald-600'],
  [/border-emerald-500\/30/g, 'border-emerald-200'],
  [/border-emerald-500\/20/g, 'border-emerald-200'],

  [/bg-amber-500\/15 text-amber-400 border border-amber-500\/20/g, 'bg-amber-50 text-amber-700 border border-amber-200'],
  [/bg-amber-500\/10/g, 'bg-amber-50'],
  [/text-amber-400/g, 'text-amber-600'],
  [/border-amber-500\/30/g, 'border-amber-200'],
  [/border-amber-500\/20/g, 'border-amber-200'],

  [/bg-blue-500\/15 text-blue-400 border border-blue-500\/20/g, 'bg-blue-50 text-blue-700 border border-blue-200'],
  [/bg-blue-500\/10/g, 'bg-blue-50'],
  [/text-blue-400/g, 'text-blue-600'],
  [/border-blue-500\/30/g, 'border-blue-200'],
  [/border-blue-500\/20/g, 'border-blue-200'],

  [/bg-purple-500\/15 text-purple-400 border border-purple-500\/20/g, 'bg-purple-50 text-purple-700 border border-purple-200'],
  [/bg-purple-500\/10/g, 'bg-purple-50'],
  [/text-purple-400/g, 'text-purple-600'],
  [/border-purple-500\/30/g, 'border-purple-200'],

  [/bg-slate-500\/15 text-slate-400 border border-slate-500\/20/g, 'bg-slate-100 text-slate-600 border border-slate-300'],
  [/bg-slate-500\/10/g, 'bg-slate-100'],
  
  // Specific fix for action categories in getActionCategoryBadge
  [/bg-slate-800 text-slate-400 border border-slate-700/g, 'bg-slate-100 text-slate-600 border border-slate-300'],
  [/bg-slate-800 text-slate-400/g, 'bg-slate-100 text-slate-600'],
  
  // Misc
  [/hover:text-white/g, 'hover:text-slate-900'],
  [/border-\[\#334155\]\/60/g, 'border-slate-200'],
  [/\[color-scheme:dark\]/g, '[color-scheme:light]']
];

let newContent = content;
replacements.forEach(([regex, replacement]) => {
  newContent = newContent.replace(regex, replacement);
});

fs.writeFileSync('src/components/UserKpiActivity.tsx', newContent);
console.log('Replaced colors successfully.');
