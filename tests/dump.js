const fs = require('fs'), E = require('../www/js/expense.js');
for (const s of fs.readFileSync(process.argv[2], 'utf8').replace(/\r/g, '').split(/={3,}/)) {
  const x = E.parseSms(s, '2026-12-25').items[0];
  console.log(x ? `${x.dir} ${x.amount} ${x.bank}` : 'null');
}
