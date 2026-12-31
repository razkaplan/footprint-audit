"""Validate an exported review against its source. No network or account operations."""
import json,sys
from pathlib import Path

def selected(data, submitted):
    if not data.get('audit') or data['audit']!=submitted.get('audit'):
        raise ValueError('Wrong audit snapshot')
    index={x['id']:x for x in data['d']}
    if len(index)!=len(data['d']): raise ValueError('Duplicate source IDs')
    seen=set()
    result={}
    for row in submitted['choices']:
        rid=row['id']
        if rid in seen or rid not in index: raise ValueError('Duplicate or unknown ID')
        seen.add(rid)
        if any(row[k]!=index[rid][k] for k in ('site','url','date')): raise ValueError('Source mismatch')
        choice=row['choice']
        if choice not in ('Keep','Discuss','Not mine','Archive','Limit audience','Remove'):
            raise ValueError('Unknown choice')
        if index[rid].get('kind') in ('Index lead','External reference','Press reference','Unconfirmed author','Mention','Archive preview') and choice not in ('Keep','Discuss','Not mine'):
            raise ValueError('Verify original ownership before acting')
        result.setdefault(choice,[]).append(rid)
    return result
if __name__=='__main__':
    print(json.dumps(selected(*(json.loads(Path(p).read_text()) for p in sys.argv[1:]))))
