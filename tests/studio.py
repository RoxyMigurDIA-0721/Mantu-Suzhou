"""End-to-end studio test: isolated server, no external services or disk database."""
import os
import csv
import io
import json
import secrets
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / '.local-test'))
from playwright.sync_api import sync_playwright, expect

pw_admin = secrets.token_hex(16)
server = subprocess.Popen(
    ['node', '-e', "require('./server').createServer().then(s=>s.listen(0,'127.0.0.1',()=>console.log(s.address().port)))"],
    cwd=ROOT, stdout=subprocess.PIPE,
    env={**os.environ, 'ADMIN_PASSWORD': pw_admin, 'LLM_API_KEY': '', 'AMAP_KEY': ''})
try:
    port = int(server.stdout.readline())
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 1060})
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{port}/', wait_until='networkidle')
        get, click = page.locator, page.click
        expect(get('.days button')).to_have_count(2)
        for width in [1440, 1180, 1024, 820, 768, 600, 390, 320]:
            page.set_viewport_size({'width': width, 'height': 860})
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.set_viewport_size({'width': 1440, 'height': 960})
        page.fill('#date', '2027-03-02')
        page.fill('#message', '杭州 3 天，2 人，预算 2000 元，第二天去博物馆')
        click('#chat button')
        expect(get('#modal')).to_contain_text('杭州')
        click('#confirm')
        expect(get('.days button')).to_have_count(3)
        click('.days [data-day="1"]')
        expect(get('#timeline')).to_contain_text('博物馆')
        click('[data-action=lock]')
        before = get('#timeline').inner_text()
        page.fill('#message', '减少步行')
        click('#chat button')
        click('#confirm')
        expect(get('#generate')).to_be_enabled()
        assert get('#mode').input_value() == '公交'
        assert '博物馆' in get('#timeline').inner_text() and before
        click('[data-action=diff]')
        expect(get('dialog')).to_contain_text('原：')
        click('#close')
        click('.days [data-day="0"]')
        get('[data-locate]').first.click()
        expect(get('.leaflet-popup')).to_be_visible()
        click('.leaflet-popup button')
        click('#around')
        expect(get('#nearby')).to_contain_text('本地')
        click('#close')
        count = get('.stop').count()
        get('[data-edit=remove]').last.click()
        expect(get('.stop')).to_have_count(count - 1)
        page.select_option('#metric', index=2)
        expect(get('#chart canvas')).to_be_visible()
        with page.expect_download() as download:
            click('[data-action=md]')
        assert '第 3 天' in download.value.path().read_text(encoding='utf-8')
        page.emulate_media(media='print')
        page.evaluate('window.print=()=>{}')
        page.emulate_media(media='screen')
        click('[data-action=pdf]')
        assert '杭州' in get('#printout').text_content()
        assert page.pdf().startswith(b'%PDF')
        click('#account')
        page.fill('#username', 'traveller')
        page.fill('#password', secrets.token_hex(10))
        click('[value=register]')
        expect(get('#account')).to_contain_text('traveller')
        click('[data-action=save]')
        expect(get('#toast')).to_contain_text('版本已保存')
        click('[data-view=explore]')
        page.select_option('#which', label='杭州')
        expect(get('#cards article')).to_have_count(12)
        get('[data-fav]').first.click()
        expect(get('#cards')).to_contain_text('已收藏')
        click('[data-view=history]')
        click('[data-restore]')
        expect(get('.days button')).to_have_count(3)
        click('#dialogue')
        expect(get('dialog')).to_contain_text('减少步行')
        click('#close')
        click('#account')
        with page.expect_navigation(wait_until='networkidle'):
            click('#logout')
        expect(get('#account')).to_contain_text('登录')
        click('#account')
        page.fill('#username', 'admin')
        page.fill('#password', pw_admin)
        click('[value=login]')
        click('[data-view=admin]')
        expect(get('.stat canvas')).to_have_count(5)
        page.once('dialog', lambda d: d.accept())
        get('#import').set_input_files(ROOT / 'examples' / 'places.csv')
        expect(get('#admin')).to_contain_text('示例湖畔书屋')
        with (ROOT / 'examples' / 'places.csv').open(encoding='utf-8') as f:
            row = next(csv.DictReader(f))
        row['name'] = 'JSON 测试'
        page.once('dialog', lambda d: d.accept())
        get('#import').set_input_files(dict(name='test.json', mimeType='application/json',
                                           buffer=json.dumps([row]).encode()))
        expect(get('#admin')).to_contain_text(row['name'])
        if os.environ.get('TEST_XLSX'):
            from openpyxl import Workbook
            row['name'] = 'Excel 测试'
            book, buf = Workbook(), io.BytesIO()
            book.active.append(list(row))
            book.active.append(list(row.values()))
            book.save(buf)
            page.once('dialog', lambda d: d.accept())
            get('#import').set_input_files(dict(name='test.xlsx', mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                                               buffer=buf.getvalue()))
            expect(get('#admin')).to_contain_text(row['name'])
        click('#create')
        for k, v in dict(city='杭州', name='新增测试', category='公园', address='湖畔', lng='120', lat='30',
                         cost='0', duration='45', open='08:00', close='17:00').items():
            page.fill(f'#resource [name={k}]', v)
        click('#resource button')
        expect(get('#admin')).to_contain_text('新增测试')
        assert not errors, errors
        print('Studio browser checks passed.')
        browser.close()
finally:
    server.terminate()
    server.wait()
