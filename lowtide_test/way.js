// Prints winning keys for the first deal of each level: 1-7 play a column, p pocket, t turn a card.
const fs = require('fs'), L = require('../lowtide/rules.js'), T = require('./deals.js');
const D = new Function(fs.readFileSync(__dirname + '/../lowtide/deals.js', 'utf8') + ';return LT_DEALS')();
for (const l in D) console.log(l, D[l][0], T.solve(D[l][0], L.LEVELS[l], 60).map(m => m === 99 ? 'p' : m === 'd' ? 't' : m + 1).join(''));
