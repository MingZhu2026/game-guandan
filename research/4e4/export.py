"""Run from game root with the 08-ownership-behavior path as argument."""
import json, runpy, sys, tempfile, shutil
from pathlib import Path
from sklearn.ensemble import HistGradientBoostingClassifier as H
import subprocess

models=[]
checks=[]
original=H.fit
def fit(self,X,y):
    original(self,X,y)
    trees=[]
    for tree, in self._predictors:
        trees.append([[float(n['value'])] if n['is_leaf'] else
            [int(n['feature_idx']),float(n['num_threshold']),int(n['left']),int(n['right'])]
            for n in tree.nodes])
    models.append([self._baseline_prediction.item(),trees])
    checks.append([[x.tolist(),float(y)] for x,y in zip(X[::17],self.predict_proba(X[::17])[:,1])])
    return self

with tempfile.TemporaryDirectory() as tmp:
    shutil.copy(Path(sys.argv[1])/'data.jsonl',tmp)
    sys.argv[1]=tmp
    H.fit=fit
    runpy.run_path('research/4e23/score.py')
    H.fit=original
assert len(models)==6
Path('models.js').write_text('const learnedTrees='+json.dumps([models[i] for i in (1,3,4)],separators=(',',':'))+';\nif(typeof module!=="undefined")module.exports=learnedTrees;\n')

subprocess.run(['node','-e',"""
const G=require('./engine'), models=require('./models');
const checks=JSON.parse(require('fs').readFileSync(0,'utf8'));
let n=0;
checks.forEach((rows,i)=> {
  for(const [x,y] of rows){
    if(Math.abs(G.learned.probability(models[i],x)-y)>1e-10)throw Error("export mismatch");
    n++;
  }
});
console.log(n,"tree predictions agree");
"""],input=json.dumps([checks[i] for i in (1,3,4)]),text=True,check=True)
