import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Load the browser module unchanged, even on Node versions assuming .js is CommonJS.
const text=await readFile(new URL('../static/js/recit.js',import.meta.url),'utf8');
const {CHAPITRES,initial,valider,avancer}=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
assert.equal(CHAPITRES.length,7);
assert.deepEqual(valider({chapitre:99,etape:0}),initial());
for(const choice of [0,1]){
  let s=initial(),total=0,objects=0,choices=0;
  while(s.chapitre<CHAPITRES.length){
    const sc=CHAPITRES[s.chapitre].scenes[s.etape];
    if(sc.objet&&!s.reponse){
      assert.equal(avancer(s,'suite'),s,'Le joueur doit interagir avec l’objet');
      s=avancer(s,'objet');assert.ok(s.reponse);objects++;
    }else if(sc.options&&!s.reponse){
      assert.equal(avancer(s,'suite'),s,'Un choix doit être fait');
      assert.equal(avancer(s,'choix',42),s);
      s=avancer(s,'choix',choice);assert.equal(s.reponse,sc.options[choice].reponse);choices++;
    }else s=avancer(s,'suite');
    assert.deepEqual(valider(JSON.parse(JSON.stringify(s))),s,'Sauvegarde et reprise');
    assert.ok(++total<100);
  }
  assert.equal(objects,7);assert.equal(choices,7);assert.equal(Object.keys(s.choix).length,7);
  assert.equal(avancer(s,'suite'),s);
  console.log('Parcours complet, choix '+choice+' : '+total+' interactions, 7 objets, 7 décisions');
}
