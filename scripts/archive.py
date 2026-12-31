"""Create a new English workbook from JSON lines. No network or deletion capability."""
import json, sys
from pathlib import Path
from collections import Counter
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

schema = {
 'posts': ('Posts','id platform account date group visibility url text context topic risk reason ownership proposal media','Id|Platform|Account|Date|Group|Visibility|Url|Text|Context|Topic|Risk|Reason|Ownership|Proposal|Media'),
 'mentions': ('Mentions','id platform date language url text context match risk reason proposal','Id|Platform|Date|Language|Url|Text|Context|Match|Risk|Reason|Proposal'),
 'coverage': ('Coverage','id platform account period language query scanned found gaps cursor','Id|Platform|Account|Period|Language|Query|Scanned|Found|Gaps|Cursor'),
 'actions': ('Actions','id target time action outcome evidence','Id|Target|Time|Action|Outcome|Evidence'),
}
def rows(src):
    seen=set()
    for line in src.read_text(encoding='utf-8-sig').splitlines():
        if not line.strip(): continue
        d=json.loads(line)
        k=d.pop('kind')
        keys=schema[k][1].split()
        if set(d)!=set(keys) or not str(d['id'] or '').strip() or str(d['id']) in seen:
            raise ValueError('Check IDs and fields for '+k)
        seen.add(str(d['id']))
        values=[str(d[x]) if d[x] is not None else '' for x in keys]
        if any(len(x.encode('utf-16-le'))>65534 for x in values):
            raise ValueError('Split oversized record '+str(d['id']))
        yield k,values

def main(src,out):
    wb=Workbook()
    wb.remove(wb.active)
    counts=Counter()
    for k,(name,fields,labels) in schema.items():
        ws=wb.create_sheet(name)
        ws.sheet_view.rightToLeft=False
        ws.freeze_panes='B2'
        ws.append(labels.split('|'))
        for i,key in enumerate(fields.split(),1):
            c=ws.cell(1,i)
            c.font=Font(bold=True,color='FFFFFF')
            c.fill=PatternFill('solid',fgColor='17475A')
            ws.column_dimensions[get_column_letter(i)].width=55 if key in ('text','context','reason','url','query') else 22
    for k,values in rows(src):
        ws=wb[schema[k][0]]
        counts[k]+=1
        for i,value in enumerate(values,1):
            c=ws.cell(counts[k]+1,i,value)
            c.data_type='s'
            c.alignment=Alignment(horizontal='left',vertical='top',wrap_text=True)
    for ws in wb: ws.auto_filter.ref=ws.dimensions
    with out.open('xb') as f: wb.save(f)
    check=load_workbook(out,read_only=True)
    streams={k:iter(check[v[0]].iter_rows(min_row=2,values_only=True)) for k,v in schema.items()}
    for k,values in rows(src):
        if [x or '' for x in next(streams[k])]!=values: raise ValueError('Archive mismatch')
    if any(next(it,None) is not None for it in streams.values()): raise ValueError('Extra rows')
    check.close()
    print('Verified', {k:counts[k] for k in schema})

if __name__=='__main__': main(*map(Path,sys.argv[1:]))
