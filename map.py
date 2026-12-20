import hashlib, glob, os, shutil, json, sys
want = json.loads(sys.stdin.read())
have = {}
for f in glob.glob('/tmp/claude-tool-results/b9e65f37-c782-5c2b-bdb0-9d0db40855dc/mcp-claude-artifacts-blob-*'):
    have[hashlib.sha256(open(f,'rb').read()).hexdigest()] = f
out = '/home/claude/sb/shaped-breath'; shutil.rmtree(out, ignore_errors=True)
miss = []
for p, h in want.items():
    if h in have:
        os.makedirs(os.path.dirname(os.path.join(out, p)) or out, exist_ok=True); shutil.copy(have[h], os.path.join(out, p))
    else: miss.append(p)
print(len(want) - len(miss), 'copied; missing:', miss)
