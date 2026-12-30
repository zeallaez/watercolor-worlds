#!/usr/bin/env python3
"""Place this skill in a project only. No app settings, account or network access."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import sys
import tempfile
from time import strftime

sys.dont_write_bytecode=True
from world import ROOT, check_integrity

SLUG="watercolor-worlds"
CLIENTS={"antigravity":".agents","codex":".agents","claude":".claude","kimi":".agents",
         "deepseek":".agents","opencode":".agents"}

def members(folder):
    found={}
    ignored={".git",".github","__pycache__",".DS_Store",".gitignore",".gitattributes","node_modules"}
    for current,dirs,files in os.walk(folder):
        dirs[:]=sorted(d for d in dirs if d not in ignored)
        for name in dirs+sorted(files):
            if name in ignored:
                continue
            p=Path(current)/name
            rel=p.relative_to(folder)
            if p.is_symlink():
                raise ValueError("请使用完整技能文件夹，发现符号链接 "+str(rel))
            if p.is_file():
                found[rel.as_posix()]=p
    return found

def digest(files):
    return {key:hashlib.sha256(path.read_bytes()).hexdigest() for key,path in files.items()}

def same(folder,expected):
    if folder.is_symlink() or not folder.is_dir():
        return False
    return digest(members(folder))==expected

def plain(project,entry):
    if entry.is_symlink() or entry.exists() and not entry.is_dir():
        raise ValueError("保留现有文件和符号链接，请使用真实项目目录 "+str(entry))
    if project not in entry.resolve().parents:
        raise ValueError("路径离开项目 "+str(entry))

def run(args):
    project=Path(args.project).expanduser().resolve()
    if not project.is_dir() or project==Path.home().resolve() or project==project.parent:
        raise ValueError("请选择已存在的具体项目目录。此安装器不更改用户级发现目录。")
    if project==ROOT or ROOT in project.parents:
        raise ValueError("请从目标项目之外的技能副本安装。")
    print("Source",ROOT)
    print("Manifest",check_integrity())
    files=members(ROOT)
    expected=digest(files)
    if "SKILL.md" not in expected or "scripts/world.py" not in expected:
        raise ValueError("请保留压缩包中的 "+SLUG+" 文件夹名及完整内容。")
    if "assets/SHA256SUMS" in expected:
        named={row.split("  ",1)[1] for row in (ROOT/"assets"/"SHA256SUMS").read_text("utf8").splitlines()}
        if set(expected)!=named|{"assets/SHA256SUMS"}:
            raise ValueError("技能中存在未列入清单的文件，请从完整发布包安装。")
    clients=args.client or ["all"]
    roots=sorted(set(CLIENTS.values()) if "all" in clients else {CLIENTS[k] for k in clients})
    plans=[]
    for entry in roots:
        base=project/entry/"skills";dest=base/SLUG
        plain(project,base.parent);plain(project,base);plain(project,dest)
        if same(dest,expected):
            linked=all(os.path.samefile(p,dest/k) for k,p in files.items())
            print("OK",dest,"linked" if linked else "identical")
            continue
        if args.check:
            raise ValueError("缺少技能或内容不一致 "+str(dest))
        if dest.exists() and not args.upgrade:
            raise ValueError("保留已有技能 "+str(dest)+"。需要更新时使用 --upgrade 保留旧版。")
        if dest.exists() and not (dest/"SKILL.md").is_file():
            raise ValueError("检测到非技能目录，不会覆盖 "+str(dest))
        plans.append((entry,dest))
    if args.check:
        return
    staged=[];completed=[]
    try:
        for entry,dest in plans:
            dest.parent.mkdir(parents=True,exist_ok=True)
            cache=Path(tempfile.mkdtemp(prefix=".watercolor-stage-",dir=dest.parent.parent))
            staged.append(cache)
            for rel,f in files.items():
                target=cache/rel
                target.parent.mkdir(parents=True,exist_ok=True)
                if args.mode=="link":
                    os.link(f,target)
                else:
                    shutil.copyfile(f,target)
            if not same(cache,expected):
                raise ValueError("校验失败 "+entry)
        for (entry,dest),stage in zip(plans,staged):
            backup=None
            if dest.exists():
                archive=project/".watercolor-worlds-archive"
                plain(project,archive)
                archive.mkdir(exist_ok=True)
                backup=Path(tempfile.mkdtemp(prefix=strftime("%Y%m%d-%H%M%S-")+entry[1:]+"-",dir=archive))/SLUG
                dest.rename(backup)
                print("Backup",backup)
            completed.append((dest,backup,stage))
            if dest.exists() or dest.is_symlink():
                raise ValueError("安装时目录已发生变化 "+str(dest))
            stage.rename(dest)
            if not same(dest,expected):
                raise ValueError("安装后校验失败 "+str(dest))
            print("Installed",dest,"("+args.mode+")")
    except Exception:
        for dest,backup,stage in reversed(completed):
            if not stage.exists() and not dest.is_symlink() and dest.is_dir():
                dest.rename(stage)
            if backup and backup.exists() and not dest.exists():
                backup.rename(dest)
        raise
    finally:
        for stage in staged:
            if stage.exists() and not stage.is_symlink():
                shutil.rmtree(stage)
    print("在此项目新开会话，使用 watercolor-worlds。No global settings changed.")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",required=True,help="existing project root")
    p.add_argument("--client",action="append",choices=["all",*CLIENTS],help="repeatable, default all")
    p.add_argument("--mode",choices=("copy","link"),default="copy",help="copy or same-volume hard links")
    m=p.add_mutually_exclusive_group()
    m.add_argument("--upgrade",action="store_true",help="move a previous installation to a project-local backup")
    m.add_argument("--check",action="store_true",help="compare files only")
    run(p.parse_args())

if __name__=="__main__":
    try:
        main()
    except (ValueError,OSError) as e:
        sys.exit("watercolor-worlds: "+str(e))
