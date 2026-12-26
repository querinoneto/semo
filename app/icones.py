import cairosvg,glob,re,os
R='android/app/src/main/res/'
s=open('www/icon.svg').read();dentro=re.search(r'<rect[^>]*/>(.*)</svg>',s,re.S).group(1)
def png(svg,o,z):cairosvg.svg2png(bytestring=svg.encode(),write_to=o,output_width=z,output_height=z)
cab=lambda b:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">{b}</svg>'
broto=lambda k:f'<g transform="translate(54 54) scale({k}) translate(-32.500 -34)">{dentro}</g>'
for d,k in dict(mdpi=1,hdpi=1.5,xhdpi=2,xxhdpi=3,xxxhdpi=4).items():
    p=f'{R}mipmap-{d}/'
    png(s,p+'ic_launcher.png',int(48*k))
    png(re.sub(r'<rect[^>]*/>','<circle cx="32" cy="32" r="32" fill="#8fd685"/>',s).replace(dentro,f'<g transform="translate(32 32) scale(.8) translate(-32 -33)">{dentro}</g>'),p+'ic_launcher_round.png',int(48*k))
    png(cab(broto(1.05)),p+'ic_launcher_foreground.png',int(108*k))
    os.makedirs(R+f'drawable-{d}',exist_ok=True)
    png(cab(f'<circle cx="54" cy="54" r="36" fill="#8fd685"/>'+broto(1)),R+f'drawable-{d}/abertura.png',int(288*k))
for f in glob.glob(R+'drawable*/splash.png'):os.remove(f)
for d in glob.glob(R+'drawable-*'):
    if not os.listdir(d):os.rmdir(d)
open(R+'values/ic_launcher_background.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#8FD685</color>\n</resources>\n')
open(R+'values/colors.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="colorPrimary">#1F8A3B</color>\n    <color name="colorPrimaryDark">#A5E2F7</color>\n    <color name="colorAccent">#1F8A3B</color>\n    <color name="ceu">#A5E2F7</color>\n</resources>\n')
f=R+'values/styles.xml';t=open(f).read()
t=re.sub(r'(<style name="AppTheme.NoActionBarLaunch"[^>]*>).*?</style>',r'''\1
        <item name="windowSplashScreenBackground">@color/ceu</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/abertura</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>''',t,flags=re.S).replace('Theme.AppCompat.DayNight.NoActionBar','Theme.AppCompat.Light.NoActionBar')
open(f,'w').write(t)
f='android/app/src/main/AndroidManifest.xml';t=open(f).read()
open(f,'w').write(t.replace('android:allowBackup="true"','android:allowBackup="false"\n        android:fullBackupContent="false"'))
f='android/app/build.gradle';t=open(f).read()
open(f,'w').write(t.replace('versionCode 1','versionCode 1').replace('versionName "1.0"','versionName "0.1"'))
