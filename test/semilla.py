# Convierte la hoja ODS original en los tres documentos iniciales.  Uso: python3 -I semilla.py hoja.ods salida/
import sys,json,zipfile,re,os
import xml.etree.ElementTree as ET
T='{urn:oasis:names:tc:opendocument:xmlns:table:1.0}'
r=ET.fromstring(zipfile.ZipFile(sys.argv[1]).read('content.xml'))
t=next(x for x in r.iter(T+'table') if x.get(T+'name')=='Control_UAS')
iso=lambda s:'-'.join(reversed(s.split('/'))) if re.fullmatch(r'\d\d/\d\d/\d{4}',s) else None
BAT={'Mavic 3T':4,'Matrice 350 RTK':6,'Matrice 4TD':4}
D,M,B={},{},{}
for row in t.iter(T+'table-row'):
    c=[]
    for x in row: c+=[' '.join(''.join(p.itertext()) for p in x if p.tag.endswith('}p')).strip()]*min(int(x.get(T+'number-columns-repeated','1')),30)
    if not c or not c[0].isdigit(): continue
    c+=['']*(14-len(c)); n=int(c[0]); d='d%03d'%n
    mod='Matrice 350 RTK' if '350' in c[1] else 'Matrice 4TD' if '4TD' in c[1] else 'Mavic 3T'
    s=[z.strip() for z in c[3].split('/')]
    para='Kronos AD' in c[1]; cad=next((iso(m) for z in c[10:] for m in re.findall(r'caduca (\S+)',z)),None)
    D[d]=dict(n=n,modelo=mod,serie=s[0],serie2=s[1] if len(s)>1 else '',asignado='UTV '+c[2] if c[2].isdigit() else 'Sección de Coordinación',
      activacion=iso(c[5]),correo=c[6],care=iso(c[7]),dri=c[8]=='SÍ',**{'pass':c[9]},paracaidas=para,paraSerie='',paraCaduca=cad,fts=False,ftsSerie='',averia=None,notas='')
    M['m%03d'%n]=dict(cod='M-%02d'%n,modelo=mod,serie=c[4],dron=d,averia=None,notas='')
    bs=[z for z in c[10:] if z.startswith('4ERP')]
    for i in range(BAT[mod]):
        k=len(B)+1; B['b%03d'%k]=dict(cod='B-%03d'%k,modelo=mod,serie=bs[i] if i<len(bs) else '',dron=d,averia=None,notas='')
os.makedirs(sys.argv[2],exist_ok=True)
for a,b in (('drones',D),('mandos',M),('baterias',B)):
    json.dump(b,open(f'{sys.argv[2]}/{a}.json','w'),ensure_ascii=False); print(a,len(b))
