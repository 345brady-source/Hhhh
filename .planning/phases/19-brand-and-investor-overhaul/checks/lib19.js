// gate: none
// Helpers for every phase 19 check (plan 19-01). RED: the self-test is written before the helpers.
const path = require('path');
const X = require(path.join(__dirname, '../../18-ui-overhaul/checks/lib18.js'));
const P19 = path.resolve(__dirname, '..');

const notBuilt = (n) => () => {
  throw new Error(`${n} is not built yet`);
};
const pictures = notBuilt('pictures');
const hasExif = notBuilt('hasExif');
const floors = notBuilt('floors');
const copy = {};

async function selfTest() {
  const fs = require('fs');
  const os = require('os');
  const L = X.L;
  await L.runParts(
    {
      pictures: async ({ check }) => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib19-pics-'));
        const p = await pictures(dir);
        check('gps.jpg carries Exif', hasExif(fs.readFileSync(p.gps)));
      },
      floors: async ({ check }) => {
        const r = await floors(null, {});
        check('a 30px button on the phone is one failure naming it', r.length === 1);
      },
      copy: async ({ check }) => {
        check('copy holds the §14 table', Object.keys(copy).length > 0);
      }
    },
    { name: 'LIB19 SELF-TEST', unit: 'cases', flag: '--case' }
  );
}

module.exports = { X, P19, pictures, hasExif, floors, copy };
if (require.main === module && process.argv.indexOf('--self-test') >= 0) selfTest();
