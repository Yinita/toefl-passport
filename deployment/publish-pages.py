#!/usr/bin/env python3
"""Prepare gh-pages from committed dist. Add --push to publish to the configured Pages source."""
import argparse, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def git(*args,**kwargs):
 return subprocess.check_output(['git',*args],cwd=ROOT,text=True,**kwargs).strip()
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--push',action='store_true');args=p.parse_args()
if git('status','--porcelain','--','dist'):
 raise SystemExit('Commit the built dist directory before preparing Pages.')
source=git('rev-parse','HEAD');tree=git('rev-parse','HEAD:dist')
parents=[]
old=subprocess.run(['git','rev-parse','--verify','refs/remotes/origin/gh-pages'],cwd=ROOT,text=True,capture_output=True)
if old.returncode==0:parents=['-p',old.stdout.strip()]
commit=git('commit-tree',tree,*parents,input=f'Publish TOEFL Passport from {source}\n')
git('update-ref','refs/heads/gh-pages',commit)
print('Prepared gh-pages:',commit)
if args.push:
 subprocess.run(['git','-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','origin','gh-pages'],cwd=ROOT,check=True)
 print('Uploaded gh-pages. Pages must be enabled separately in repository settings.')
