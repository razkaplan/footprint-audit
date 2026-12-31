"""Create a private review dashboard from normalized JSON, never network or delete."""
import sys,json,re,shutil,datetime
from pathlib import Path
patterns={
'Politics':r'פוליטי|ממשל[הת]|ראש הממשלה|נתניהו|(?<![א-ת])[שלמוב]?ביבי(?![א-ת])|יותרמביבי|ליכוד|יאיר לפיד|יש עתיד|בחירות|מפלג[הת]|בנט(?![א-ת])|(?<!בית )הכנסת(?![א-ת])|ראש העיר|עיריית|ברקוביץ|שמאלני|ימני[םת]|מחאה|מפגינ|הפגנה|מהפכה משטרית|רפורמה משפטית|בג[״"]צ|הסבירות|כיבוש|התנחלו|מתנחלי|דמוקרטי|קואליציה|אופוזיציה|שמעון פרס|הצעת חוק|מועצת העיר|הצבעה|ראש עיר|שר האוצר|אובמה|טראמפ|Obama|Netanyahu|Trump|\b(?:politics|elections?|political|parliament|president|democracy)\b|سياسة|политик',
'News':r'חדשות|מאקו|מעריב|לוואלה|לערוך את וואלה|ידיעות אחרונות|עיתונאי|שריפה בקרייה|ערוץ (?:1|2|10|12|13)\b|כתבה|עיתון|שידור חי|פיגוע|חמאס|טילים|מלחמה|רעידת אדמה|מהדורת|#טמקא|אוקראינה|ISIS|\b(?:breaking news|headlines|journalism|gaza|hamas|ukraine|reuters)\b|أخبار|новости',
'Drugs':r'(?<![א-ת])[ובכלמהש]{0,2}(?:סם|סמים|גראס|קנאביס|קנביס|מריחואנה|חשיש|קוקאין|הרואין|אקסטזי|וויד|ג[׳\x27]וינט|שאכטה|מסומם|לגליזציה|קריסטל מת|קוק בדם)(?![א-ת])|\b(?:cocaine|weed|cannabis|marijuana|heroin|meth|mdma|recreational drugs|drug use|psychedelics|hashish)\b|مخدرات|наркотик',
'Gambling':r'(?<![א-ת])[הבלכמו]{0,2}(?:הימור(?:ים|י)?|פוקר|להמר|קזינו|בלאק ג.ק|לוטו|טוטו|רולטה)(?![א-ת])|\b(?:casino|gambling|poker|roulette|blackjack|sports betting|lottery)\b|قمار|казино',
'Alcohol':r'(?<![א-ת])[הובכלמ]{0,3}(?:אלכוהול|בירה|בירות|יין|ויסקי|וויסקי|וודקה|וודקא|טקילה|ערק|שמפניה|שמפניות|קוקטייל|שיכור(?:ה|ים|ות)?|שכרות|ליקר|מוחיטו|בארמן)(?![א-ת])|\b(?:alcohol|wine|beer|vodka|whisk[e]?y|cocktails?|drunk|tequila|champagne)\b|كحول|алкоголь',
'Crime & violence':r'(?<![א-ת])[ושהבכל]{0,2}(?:גנב|גנבו|גניבה|שוד|מעצר|נעצר|עבירה|עבריינ\w*|הונאה|שוחד|שחיתות|פלילי\w*|מרמה|סחיטה|אלימות|רצח|אונס|איומים|הסתה|טרור|פיגוע\w*|פריצה|תקיפה|זיוף|הטרדה|הלבנת הון|לא חוקי|בלתי חוקי|הברחה)(?![א-ת])|\b(?:fraud|theft|crime|assault|murder|illegal|bribery|terrorism|violence)\b|جريمة|преступлен',
'Harsh language':r'תמותו|מפגר|מטומט|חולה בראש|שרמוט|בן זונה|זונות|אל תתרבו|אלתתרבה|פאקינג|כל הזין|אידיוט|טמבל|שחרר אותנו|(?<![א-ת])חרא(?![א-ת])|\b(?:fuck|fucking|bullshit|asshole|idiot)\b',
'Work & tech':r'שיווק|הייטק|סטארטאפ|בינה מלאכותית|פודקאסט|\b(?:marketing|AI|GTM|SaaS|developer|Bright Data|robotics|startup|SQream|database|data|podcast)\b'}
def enrich(x):
 t=re.sub(r'https?://\S+',' ',x['title'])
 tags={k:list(dict.fromkeys(m.group() for m in re.finditer(p,t,re.I)))[:5] for k,p in patterns.items()}
 tags={k:v for k,v in tags.items() if v}
 if re.search(r'מצלמות החדשות|הודעות חדשות|הטייס החדשות|הרוחות החדשות|ישנות וגם חדשות|בדיחות חדשות|דרכים חדשות',t) and tags.get('News')==['חדשות']:tags.pop('News')
 if 'צלול כיין' in t:tags.pop('Alcohol',None)
 if x['site']=='N12':tags['News']=['N12']
 if re.search(r'עיר הבירה|הבירה הרשמית',t):tags.pop('Alcohol',None)
 if re.search(r'הימור מושכל|זכיתי בלוטו',t):tags.pop('Gambling',None)
 if x['site']=='Instagram' and x['kind']=='Media link':tags={}
 for k in x.pop('exclude',[]):tags.pop(k,None)
 tags.update(x.pop('include',{}))
 x['topics']=tags
 action,why='Keep','No specific reason to remove this item was identified in the available text.'
 if x.get('flag') or x.get('hidden'):action,why='Review','Check the original audience and context. Hiding a post from a profile can leave it public.' if x.get('hidden') else 'Previously flagged for manual review. Check the original wording.'
 if 'Politics' in tags:action,why='Review','Check whether the original framing still represents your view. A political position alone is not a removal reason.'
 if 'News' in tags and x['site']=='N12':action,why='Keep','This is a newsroom byline. Reporting a story does not imply endorsement.'
 elif set(tags)&{'Crime & violence','Drugs','Gambling','Alcohol','Harsh language'}:action,why='Review','Read the full thread to separate commentary, quotation and humor from personal claims.'
 if x['kind'] in ('Mention','Unconfirmed author','Media link') or not t.strip() or t.strip() in ('No text in log','Media only'):action,why='Verify','Check authorship and any missing caption or media before deciding.'
 if x.get('override'):action,why=x.pop('override')
 x['action']=action;x['why']=why
 return x
def build(src,dest):
 a=json.loads(Path(src).read_text())
 assert a['audit'] and len({x['id'] for x in a['d']})==len(a['d'])
 for x in a['d']:
  assert re.fullmatch(r'R[0-9]+',x['id']) and x['url'].startswith(('https://','http://'))
  enrich(x)
 dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
 for name in ['index.html','app.js','review.js','archive.js']:shutil.copyfile(Path(__file__).resolve().parents[1]/'assets'/'dashboard'/name,dest/name)
 (dest/'data.json').write_text(json.dumps(a,ensure_ascii=False))
if __name__=='__main__':build(*sys.argv[1:])
