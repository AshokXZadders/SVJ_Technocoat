"""Japanese fonts cut down to the characters the pages use. Run again after changing Japanese text (needs the full fonts from npm: @expo-google-fonts/zen-kaku-gothic-new and yuji-boku)."""
import re, sys, glob, subprocess
F = sys.argv[1]; T = []
for f in 'abc': T += [l.rstrip('\n').split('¦')[4] for l in open(f'build/i18n/{f}.txt', encoding='utf8')]
import i18n; T += [v[3] for v in i18n.JS_MISC.values()] + [v[3] for v in i18n.WORDS.values()] + [i18n.SAMPLE['ja'], i18n.STEP['ja'], '「」日本語']
allc = set(''.join(T)); kana = {chr(c) for c in range(0x3041, 0x30ff)} | set('、。・「」()!?:~〜ー…')
nl = {c for c in allc if ord(c) > 0x7f} | kana
hand = set(''.join(''.join(re.findall(r'\{([^}]*)\}', t)) for t in T)) | set('。、!?')
head = {c for t in T if len(t) < 48 for c in t if ord(c) > 0x7f} | kana
for out, src, ch in (('ja-text', 'zen-kaku-gothic-new/400Regular/ZenKakuGothicNew_400Regular', nl), ('ja-bold', 'zen-kaku-gothic-new/700Bold/ZenKakuGothicNew_700Bold', nl),
                     ('ja-head', 'zen-kaku-gothic-new/900Black/ZenKakuGothicNew_900Black', head), ('ja-hand', 'yuji-boku/400Regular/YujiBoku_400Regular', hand)):
    open('/tmp/_c.txt', 'w').write(''.join(sorted(ch)))
    subprocess.run([sys.executable, '-m', 'fontTools.subset', f'{F}/@expo-google-fonts/{src}.ttf', '--text-file=/tmp/_c.txt', '--flavor=woff2', '--layout-features=palt,kern', f'--output-file=assets/fonts/{out}.woff2'], check=True)
    print(out, len(ch))
