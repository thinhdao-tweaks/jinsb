#!/usr/bin/env python3
# python3 congcu/dang.py      dựng repo.json, packages/, icons/ và CHANGELOG.md từ source/
# Mỗi lần ra bản mới: tăng "version" và thêm một mục vào "changes" trong package.json của tweak. Thiếu thì dừng, không dựng gì.
# Nhánh main là nguồn công khai. Nhánh khác (beta) là nguồn thử: tên thêm chữ Beta, ảnh nền cam. Thử xong thì gộp beta vào main rồi chạy lại trên main.
#   "changes": [ { "v": "1.1", "ngay": "1/1/2027", "moi": ["..."] }, ... ]      mới nhất đứng đầu; "moi" rỗng = người dùng không thấy gì khác; thêm "en": ["..."] nếu có bản tiếng Anh
# Bản gần nhất có nội dung được ghi vào phần giới thiệu và cuối trang cài đặt. Đủ lịch sử thì ở CHANGELOG.md.
import hashlib, json, os, subprocess, sys
GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(GOC)
doc = lambda p: json.load(open(p, encoding='utf-8'))
CHINH = ('id', 'name', 'version', 'author', 'description', 'section', 'only', 'app')
nguon = doc('source/source.json'); nhanh = subprocess.run(['git', 'branch', '--show-current'], capture_output=True, text=True).stdout.strip()
if nhanh != 'main': nguon['name'] += ' Beta'; nguon['icon'] = 'robot-beta.png'; nguon['description'] = 'Bản thử trước khi đưa lên nguồn chính. Có thể còn lỗi.'
cu = {p['id']: p for p in doc('repo.json')['packages']} if os.path.isfile('repo.json') else {}
goi, tep, nhat_ky, loi = [], {}, ['# Có gì mới', ''], []
for ten in sorted(os.listdir('source/tweaks')):
    d = f'source/tweaks/{ten}'; p = doc(f'{d}/package.json'); js = open(f'{d}/tweak.js', encoding='utf-8').read(); ds = p.get('changes', [])
    if not ds or ds[0]['v'] != p['version']: loi.append(f'{ten}: bản {p["version"]} chưa có ghi chú ở đầu "changes"'); continue
    if f'{p["name"]} {p["version"]}' not in js.split('\n', 1)[0]: loi.append(f'{ten}: dòng đầu tweak.js chưa ghi bản {p["version"]}')
    goc = [r for r in p.get('prefs', [])]; c = cu.get(p['id'])
    if c and c['version'] == p['version'] and os.path.isfile(c['file']):
        o = doc(c['file'])
        if o['script'] != js or [r for r in o['prefs'] if not r.get('title', '').startswith('Mới ở bản ')] != goc: loi.append(f'{ten}: mã hoặc cài đặt đã đổi mà vẫn là bản {p["version"]}')
    co = [x for x in ds if x['moi']]
    gt = p['description'] + ''.join(f'\n\nMới ở bản {x["v"]} ({x["ngay"]})\n' + '\n'.join('- ' + m for m in x['moi']) + ('\n\nEN\n' + '\n'.join('- ' + m for m in x['en']) if x.get('en') else '') for x in co[:1])
    than = {k: (gt if k == 'description' else p[k]) for k in CHINH if k in p}
    than['prefs'] = goc + ([{'kind': 'note', 'title': f'Mới ở bản {co[0]["v"]} ({co[0]["ngay"]}): ' + '. '.join(co[0]['moi']) + '.' + (f'\nNew in {co[0]["v"]}: ' + '. '.join(co[0]['en']) + '.' if co[0].get('en') else '')}] if co else []); than['script'] = js
    b = json.dumps(than, ensure_ascii=False, indent=1).encode(); h = hashlib.sha256(b).hexdigest(); f = f'packages/{p["id"]}-{p["version"]}-{h[:8]}.json'; tep[f] = b       # tên tệp theo nội dung: ai còn giữ danh sách cũ vẫn tải đúng tệp cũ
    m = {k: than[k] for k in CHINH if k in than}; m.update(file=f, sha256=h)
    if os.path.isfile(f'{d}/icon.png'): m['icon'] = f'icons/{p["id"]}.png'; tep[m['icon']] = open(f'{d}/icon.png', 'rb').read()
    goi.append(m); nhat_ky += [f'## {p["name"]}', '']
    for x in ds: nhat_ky += [f'**{x["v"]}** ({x["ngay"]})', ''] + [f'- {m}' for m in x['moi'] or ['Đổi tên, icon hoặc lời giới thiệu']] + [f'- EN: {m}' for m in x.get('en', [])] + ['']
if loi: sys.exit('Chưa dựng:\n  ' + '\n  '.join(loi))
tep[nguon['icon']] = open('source/' + nguon['icon'], 'rb').read(); tep['CHANGELOG.md'] = '\n'.join(nhat_ky).encode()
tep['repo.json'] = json.dumps({'name': nguon['name'], 'description': nguon.get('description', ''), 'packages': goi, 'icon': nguon['icon']}, ensure_ascii=False, indent=1).encode()
for f, b in tep.items(): os.makedirs(os.path.dirname(f) or '.', exist_ok=True); open(f, 'wb').write(b)
print(nguon['name'], '(' + nhanh + ')'); print('\n'.join(f'{m["name"]} {m["version"]}' for m in goi))
