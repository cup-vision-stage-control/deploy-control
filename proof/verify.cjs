'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const repo='cup-vision-stage-control/deploy-control';
const probe='proof/allowed-marker.txt';
const marker='CV14 isolated Environment verification only\n';
const sha=/^[a-f0-9]{40}$/;
function validate(p,tree){
 return !!(p&&tree&&p.base?.ref==='staging-proof'&&p.base?.repo?.full_name===repo&&p.head?.repo?.full_name===repo&&
  sha.test(p.base?.sha??'')&&sha.test(p.head?.sha??'')&&p.base.sha!==p.head.sha&&tree.addedExactly===probe&&
  tree.mode==='100644'&&tree.content===marker);
}
function inspect(git,p){
 if(!sha.test(p?.head?.sha??'')||!sha.test(p?.base?.sha??''))throw Error('bad input');
 if(git(['rev-list','--parents','-n','1',p.head.sha]).trim()!==p.head.sha+' '+p.base.sha)return {};
 if(git(['diff','--no-renames','--name-status',p.base.sha,p.head.sha]).trim()!=='A\t'+probe)return {};
 if(!/^100644 blob [a-f0-9]{40}\tproof\/allowed-marker\.txt$/.test(git(['ls-tree',p.head.sha,'--',probe]).trim()))return {};
 return {addedExactly:probe,mode:'100644',content:git(['show',p.head.sha+':'+probe])};
}
if(require.main===module){
 try{
  const {pull_request:p}=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  if(process.env.GITHUB_EVENT_NAME!=='pull_request'||process.env.GITHUB_REPOSITORY!==repo)throw Error('wrong event');
  const git=a=>execFileSync('git',a,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:5000,maxBuffer:65536});
  if(!validate(p,inspect(git,p)))throw Error('wrong change');
  console.log('ISOLATED_PR_MARKER_PASS');
 }catch{console.log('ISOLATED_PR_MARKER_REJECTED');process.exitCode=1;}
}
module.exports={validate,inspect,marker,probe};
