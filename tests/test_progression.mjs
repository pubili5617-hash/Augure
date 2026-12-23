import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const js=await readFile(new URL('../static/js/progression.js',import.meta.url));
const {mondeTermine,mondeOuvert,niveauOuvert,mondeActuel}=await import('data:text/javascript;base64,'+js.toString('base64'));
const regions=JSON.parse(await readFile(new URL('../static/histoire/campagne.json',import.meta.url)));
const all=regions.flatMap(r=>r.niveaux);
let progress={};
const stars=id=>progress[id]||0;
assert.equal(mondeActuel(regions,stars),0);
assert.deepEqual(all.filter(n=>niveauOuvert(regions,n,stars)).map(n=>n.id),[1]);
assert.equal(mondeOuvert(regions,1,stars),false);
// Une sauvegarde ancienne ayant sauté un royaume ne permet pas de contourner le verrou.
progress[5]=3;progress[6]=3;progress[29]=3;
assert.equal(mondeOuvert(regions,1,stars),false);
assert.equal(niveauOuvert(regions,all[5],stars),false);
assert.equal(niveauOuvert(regions,all[4],stars),false);
progress={};
for(const [c,region] of regions.entries()){
  assert.ok(mondeOuvert(regions,c,stars));
  assert.equal(mondeActuel(regions,stars),c);
  for(const [i,n] of region.niveaux.entries()){
    assert.ok(niveauOuvert(regions,n,stars));
    if(i+1<region.niveaux.length)assert.equal(niveauOuvert(regions,region.niveaux[i+1],stars),false);
    if(c+1<regions.length)assert.equal(mondeOuvert(regions,c+1,stars),false);
    progress[n.id]=1;
  }
  assert.ok(mondeTermine(region,stars));
  if(c+1<regions.length)assert.ok(mondeOuvert(regions,c+1,stars));
}
assert.ok(all.every(n=>niveauOuvert(regions,n,stars)));
assert.equal(mondeActuel(regions,stars),5);
console.log('29 niveaux, 6 mondes : ouverture séquentielle, anciennes étoiles conservées, 1 étoile suffit.');
