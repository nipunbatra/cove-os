"""Verify saved documents and window restoration against real previous builds."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright, expect

project = Path(__file__).resolve().parents[1]


def check(p, version, engine):
    with tempfile.TemporaryDirectory() as directory:
        old = Path(directory, 'Cove.html')
        subprocess.run(['git', 'archive', '--format=tar', '-o', directory+'/release.tar', version],
                       cwd=project, check=True)
        subprocess.run(['tar', '-xf', 'release.tar'], cwd=directory, check=True)
        subprocess.run([sys.executable, 'build.py'], cwd=directory, check=True)
        options = {}
        if engine == 'chromium' and os.getenv('CHROMIUM'):
            options['executable_path'] = os.environ['CHROMIUM']
        browser = getattr(p, engine).launch(**options)
        try:
            page = browser.new_page(viewport={'width':1350,'height':820})
            page.set_default_timeout(5000)
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)[:250]))
            q = page.locator
            page.route("https://**", lambda route: route.abort())
            page.goto(old.resolve().as_uri())
            q('[data-dock=notes]').click()
            q('#noteText').fill('Before '+version)
            if version == 'v1.0.0':
                q('[data-dock=finch]').click()
                expect(q('#pages canvas').first).to_be_visible()
            else:
                q('[data-dock=terminal]').click()
                q('#shellInput').fill('echo print(17*3) > before.py')
                q('#shellInput').press('Enter')
                q('[data-dock=browser]').click()
                q('#win-browser [data-do=zoom]').click(button='right')
                q('[data-do="pair:notes"]').click()
            if version in ('v1.3.0','v1.4.0','v1.5.0'):
                q('[data-do=webNew]').click()
                q('[data-dock=code]').click()
                expect(q('.sourceTab')).to_have_count(1)
            shutil.copyfile(project / 'Cove.html', old)
            page.reload()
            expect(q('body')).to_have_attribute('data-ready','yes')
            expect(q('#noteText')).to_have_value('Before '+version)
            if version == 'v1.0.0':
                expect(q('#win-finch')).to_be_visible()
            else:
                if version in ('v1.3.0','v1.4.0','v1.5.0'):
                    expect(q('.webTab')).to_have_count(2)
                    expect(q('.sourceTab')).to_have_count(1)
                expect(q('#win-browser')).to_have_css('width','673px')
                expect(q('#win-notes')).to_have_css('left','677px')
                q('[data-dock=terminal]').click()
                q('#shellInput').fill('code before.py')
                q('#shellInput').press('Enter')
                expect(q('.cm-content')).to_contain_text('print(17*3)')
                q('[data-do=codeRun]').click()
                expect(q('#code-termLog')).to_contain_text('51')
            assert not errors, errors
            print(engine, version, 'upgrade passed', flush=True)
        finally:
            browser.close()


with sync_playwright() as p:
    for version in ('v1.0.0', 'v1.2.0', 'v1.3.0', 'v1.4.0','v1.5.0'):
        for engine in sys.argv[1:] or ('chromium', 'webkit'):
            check(p, version, engine)
