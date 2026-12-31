"""Makes the masala pages, sitemap.xml, robots.txt and the business details.
Run after any change here:  python src/seo.py
When shreeshaktimasale.in works, change BASE to https://shreeshaktimasale.in/ and run it again."""
import json, re, pathlib, html, urllib.parse
BASE = 'https://shree-shakti-masale.vipin-rawat2805.workers.dev/'
DATE = '2026-12-31'
ROOT = pathlib.Path(__file__).resolve().parent.parent
PHONE, SHOWN = '917291926565', '72919 26565'
e = html.escape
STORE = 'Keep it in a dry, airtight jar in a cool place, away from the stove and sunlight. Always use a dry spoon, because moisture makes powder form lumps.'
ORDER = f'Send us a message on WhatsApp or call {SHOWN}. We reply with the price, pack sizes and delivery for your area.'
P = [
 dict(id='turmeric', slug='haldi-powder', name='Haldi Powder', short='Haldi', en='turmeric powder', hi='हल्दी',
  title='Haldi Powder (Turmeric) in Greater Noida | Shree Shakti',
  desc=f'Shree Shakti haldi powder: turmeric is the only ingredient, with no artificial colours or preservatives. Made in Greater Noida. Order on WhatsApp {SHOWN}.',
  intro='Everyday turmeric powder for dal, sabzi and marinades. Turmeric is the only thing on the ingredients line.',
  hindi='श्री शक्ति हल्दी पाउडर में सिर्फ़ हल्दी है। कोई आर्टिफ़िशियल रंग या प्रिज़र्वेटिव नहीं। दाल, सब्ज़ी और हल्दी दूध के लिए।',
  use=[('Dal and sabzi','Add it to hot oil with the onions, or straight into the dal while it boils. About ¼ to ½ teaspoon is usually enough for four people.'),('Marinades','Mix with curd, salt and degi mirchi for paneer, vegetables or tandoori dishes.'),('Haldi doodh','Simmer a pinch in milk for a few minutes so the raw taste goes away.')],
  tip='Haldi burns quickly in very hot oil and turns bitter. Lower the flame before you add it, and cook it for a few seconds only.',
  faq=[('What is in Shree Shakti haldi powder?','Only turmeric. There are no artificial colours and no artificial preservatives.')]),
 dict(id='chilli', slug='degi-mirchi-powder', name='Degi Mirchi Powder', short='Degi Mirchi', en='red chilli powder', hi='देगी मिर्ची',
  title='Degi Mirchi Powder in Greater Noida | Shree Shakti',
  desc=f'Shree Shakti degi mirchi powder for red colour with mild heat. Chilli is the only ingredient, no artificial colours. Greater Noida. WhatsApp {SHOWN}.',
  intro='Red chilli powder that gives curries a red colour with mild heat. Chilli is the only thing on the ingredients line.',
  hindi='श्री शक्ति देगी मिर्ची से सब्ज़ी में लाल रंग आता है और तीखापन हल्का रहता है। इसमें सिर्फ़ मिर्च है, कोई आर्टिफ़िशियल रंग नहीं।',
  use=[('Curries and gravies','Add it to the onion and tomato masala once the oil is warm, so the colour spreads through the gravy.'),('Paneer and tandoori','Mix with curd, haldi and salt, then coat and rest before cooking.'),('Tadka','Take the pan off the flame, add the powder, then pour it over dal straight away.')],
  tip='For a brighter red, stir the powder into a spoon of water or curd first. It will not burn when it touches the hot oil.',
  faq=[('Is degi mirchi very spicy?','No. Degi mirchi is used mainly for red colour, with mild heat. Add a little first and adjust to your taste.'),('Is colour added to it?','No. Chilli is the only ingredient, and there are no artificial colours.')]),
 dict(id='coriander', slug='dhaniya-powder', name='Dhaniya Powder', short='Dhaniya', en='coriander powder', hi='धनिया',
  title='Dhaniya Powder (Coriander) in Greater Noida | Shree Shakti',
  desc=f'Shree Shakti dhaniya powder: coriander is the only ingredient, no artificial colours or preservatives. Made in Greater Noida. Order on WhatsApp {SHOWN}.',
  intro='Coriander powder that gives body and aroma to gravies, sabzi and stuffing. Coriander is the only thing on the ingredients line.',
  hindi='श्री शक्ति धनिया पाउडर में सिर्फ़ धनिया है। ग्रेवी, सब्ज़ी, कोफ़्ता और पराठे की स्टफ़िंग के लिए।',
  use=[('Gravies','Add it with haldi and degi mirchi after the onions brown. It also helps thicken the gravy.'),('Dry sabzi','Sprinkle it over aloo, gobhi or bhindi for the last few minutes.'),('Paratha and kofta','Mix it into the potato, paneer or vegetable stuffing with salt and green chilli.')],
  tip='Dhaniya powder is mild, so most dishes take about twice as much of it as haldi and mirchi.',
  faq=[('What is in Shree Shakti dhaniya powder?','Only coriander. There are no artificial colours and no artificial preservatives.')]),
 dict(id='garam', slug='garam-masala', name='Garam Masala', short='Garam Masala', en='blended spices', hi='गरम मसाला', blend=1,
  title='Garam Masala in Greater Noida | Shree Shakti Masale',
  desc=f'Shree Shakti garam masala, a new spice blend for chole, rajma and biryani. Made in Greater Noida. Ask for price and pack sizes on WhatsApp {SHOWN}.',
  intro='Our new blend of ground spices for chole, rajma and biryani. The pack design is being finished now.',
  hindi='श्री शक्ति गरम मसाला हमारा नया मसाला है। छोले, राजमा और बिरयानी के लिए। पैक का डिज़ाइन अभी तैयार हो रहा है।',
  use=[('Chole and rajma','Stir in a little for the last few minutes, then cover the pan and let it rest.'),('Biryani and pulao','Sprinkle it between the layers of rice before the final dum.'),('Everyday sabzi','A pinch at the end is enough for a family-size sabzi.')],
  tip='Add garam masala near the end of cooking. Long boiling takes away much of its aroma.',
  faq=[('Which spices are in the garam masala?','It is a blend of ground spices. The full ingredients list will be printed on the final pack. Message us if you need to know about a particular spice.')]),
 dict(id='chat', slug='chaat-masala', name='Chaat Masala', short='Chaat Masala', en='blended spices', hi='चाट मसाला', blend=1,
  title='Chaat Masala in Greater Noida | Shree Shakti Masale',
  desc=f'Shree Shakti chaat masala, a new blend for chaat, fruit, salad and raita. Made in Greater Noida. Ask for price and pack sizes on WhatsApp {SHOWN}.',
  intro='Our new blend for chaat, fruit, salad and raita. The pack design is being finished now.',
  hindi='श्री शक्ति चाट मसाला हमारा नया मसाला है। चाट, फल, सलाद और रायते के लिए। पैक का डिज़ाइन अभी तैयार हो रहा है।',
  use=[('Fruit and salad','Sprinkle a pinch over cut fruit, cucumber or onion just before serving.'),('Chaat and snacks','Use it on aloo chaat, pakora, fries or roasted corn.'),('Raita and drinks','Stir a little into curd, chaas or nimbu paani.')],
  tip='Chaat masala is used after cooking. Taste the dish before you add more salt.',
  faq=[('Which spices are in the chaat masala?','It is a blend of spices. The full ingredients list will be printed on the final pack. Message us if you need to know about a particular spice.')]),
]
HOME_FAQ = [
 ('Where is Shree Shakti Masale made?','In Devla, Greater Noida, Uttar Pradesh. The address is Khasra No. 178, Devla, Greater Noida 201306.'),
 ('How do I order?', ORDER),
 ('Do the powders have artificial colours?','No. Our haldi, degi mirchi and dhaniya have no artificial colours and no artificial preservatives. Each one has a single ingredient.'),
 ('How long do the packs last?','Haldi, degi mirchi and dhaniya are best before 12 months from the date of manufacture. Store them cool and dry.'),
 ('Can shops and restaurants ask for larger orders?', f'Yes, you can ask. Call or WhatsApp {SHOWN} with the masale and quantity you need, and we will tell you what is possible.'),
]
ORG = {'@type':['Organization','LocalBusiness'],'@id':BASE+'#business','name':'Shree Shakti Masale','alternateName':['Shree Shakti','श्री शक्ति मसाले'],'description':'Maker of haldi, degi mirchi, dhaniya, garam masala and chaat masala in Greater Noida.','telephone':'+91 72919 26565','url':BASE,'image':BASE+'assets/share.jpg','logo':BASE+'assets/icon-512.png','identifier':{'@type':'PropertyValue','name':'FSSAI Lic. No.','value':'22726446002772'},'address':{'@type':'PostalAddress','streetAddress':'Khasra No. 178, Devla','addressLocality':'Greater Noida','addressRegion':'Uttar Pradesh','postalCode':'201306','addressCountry':'IN'},'contactPoint':{'@type':'ContactPoint','telephone':'+91 72919 26565','contactType':'sales','areaServed':'IN','availableLanguage':['Hindi','English']}}
def ld(*g): return '<script type="application/ld+json">\n'+json.dumps({'@context':'https://schema.org','@graph':list(g)},ensure_ascii=False,separators=(',',':'))+'\n</script>'
def faq_html(f): return ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in f)
def wa(t): return f'https://wa.me/{PHONE}?text={urllib.parse.quote(t)}'

def page(p):
    url = BASE+p['slug']+'/'; full = f"Shree Shakti {p['name']}"
    facts = [('Ingredients','A blend of spices. The full list will be on the final pack.' if p.get('blend') else p['en'].replace(' powder','').replace('red ','').capitalize()+' only')]
    if not p.get('blend'): facts += [('Nothing artificial','No artificial colours or preservatives'),('Keeps for','12 months from the date of manufacture')]
    facts += [('Made in','Devla, Greater Noida'),('FSSAI Lic. No.','22726446002772')]
    faq = p['faq']+[(f"How should I store {p['short'].lower()}?", STORE),(f"Where can I buy {p['name'].lower()} in Greater Noida?", ORDER)]
    prod = {'@type':'Product','@id':url+'#product','name':full,'alternateName':p['hi'],'description':p['intro'],'image':BASE+f"assets/pack-{p['id']}-f.webp",'url':url,'category':'Spices','brand':{'@type':'Brand','name':'Shree Shakti'},'manufacturer':{'@id':BASE+'#business'}}
    crumbs = {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Shree Shakti Masale','item':BASE},{'@type':'ListItem','position':2,'name':p['name'],'item':url}]}
    others = ''.join(f'''<a data-w="{o['id']}" href="../{o['slug']}/"><img src="../assets/pack-{o['id']}-t.webp" alt="" width="108" height="139" loading="lazy"><span>{o['name']}</span></a>''' for o in P if o is not p)
    return f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(p['title'])}</title>
<meta name="description" content="{e(p['desc'])}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="{dict(turmeric='#04222b',chilli='#1f0508',coriander='#0a2212',garam='#1d0e06',chat='#180a2c')[p['id']]}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Shree Shakti Masale">
<meta property="og:title" content="{e(full)}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}assets/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="../assets/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="../assets/icon-192.png">
<link rel="preload" href="../fonts/rozha.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../fonts/mukta.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/page.css?v=1">
{ld(prod,crumbs,ORG)}
</head>
<body data-w="{p['id']}">
<header class="hero">
  <nav class="wrap" aria-label="Main"><a class="logo" href="../" aria-label="Shree Shakti Masale, home"></a><div><a href="../#masale">All masale</a><a class="btn" href="../#order">Order</a></div></nav>
  <div class="wrap in">
    <div>
      <p class="crumb"><a href="../">Shree Shakti Masale</a> / {e(p['name'])}</p>
      <h1>{e(p['name'])}</h1>
      <p class="hi" lang="hi">{p['hi']}</p>
      <p class="intro">{e(p['intro'])}</p>
      <div class="act"><a class="btn" href="{wa(f"Namaste Shree Shakti Masale, I would like to order {p['name']}. Please share the price, pack sizes and delivery details.")}" target="_blank" rel="noopener">Order on WhatsApp</a><a class="btn alt" href="tel:+{PHONE}">Call {SHOWN}</a></div>
    </div>
    <img class="pack" src="../assets/pack-{p['id']}-s.webp" alt="{e(full)} pack{', planned design' if p.get('blend') else ''}" width="520" height="670" fetchpriority="high">
  </div>
</header>
<main>
  <section class="wrap"><dl>{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a,b in facts)}</dl></section>
  <section class="wrap two"><div><h2>How to use {e(p['short'].lower())}</h2><p class="tip">{e(p['tip'])}</p></div><div class="uses">{''.join(f'<h3>{e(a)}</h3><p>{e(b)}</p>' for a,b in p['use'])}</div></section>
  <section class="wrap two" lang="hi"><h2 lang="hi">{p['hi']}</h2><p class="big">{p['hindi']}</p></section>
  <section class="wrap two"><h2>Questions</h2><div class="faq">{faq_html(faq)}</div></section>
  <section class="wrap"><h2>More masale</h2><div class="more">{others}</div></section>
</main>
<footer><div class="wrap"><p><b>Shree Shakti Masale</b><br>Khasra No. 178, Devla, Greater Noida, Gautam Buddha Nagar, Uttar Pradesh 201306</p><p><a href="tel:+{PHONE}">Call {SHOWN}</a><a href="https://wa.me/{PHONE}" target="_blank" rel="noopener">WhatsApp</a><a href="../">Home</a></p></div></footer>
</body>
</html>
'''

if __name__ == '__main__':
    for p in P:
        d = ROOT/p['slug']; d.mkdir(exist_ok=True); (d/'index.html').write_text(page(p),encoding='utf-8',newline='\n')
    urls = [('',['assets/share.jpg'])]+[(p['slug']+'/',[f"assets/pack-{p['id']}-f.webp"]) for p in P]
    (ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+''.join(f'<url><loc>{BASE}{u}</loc><lastmod>{DATE}</lastmod>'+''.join(f'<image:image><image:loc>{BASE}{i}</image:loc></image:image>' for i in im)+'</url>\n' for u,im in urls)+'</urlset>\n',encoding='utf-8',newline='\n')
    (ROOT/'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n',newline='\n')
    f = ROOT/'index.html'; s = f.read_text(encoding='utf-8')
    s = re.sub(r'(<link rel="canonical" href=")[^"]*',lambda m:m[1]+BASE,s)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*',lambda m:m[1]+BASE,s)
    s = re.sub(r'(<meta property="og:image" content=")[^"]*',lambda m:m[1]+BASE+'assets/share.jpg',s)
    site = {'@type':'WebSite','@id':BASE+'#site','url':BASE,'name':'Shree Shakti Masale','inLanguage':'en-IN','publisher':{'@id':BASE+'#business'}}
    lst = {'@type':'ItemList','name':'Shree Shakti masale','itemListElement':[{'@type':'ListItem','position':i+1,'name':p['name'],'url':BASE+p['slug']+'/'} for i,p in enumerate(P)]}
    s = re.sub(r'<script type="application/ld\+json">.*?</script>',lambda m:ld(ORG,site,lst),s,flags=re.S)
    s = re.sub(r'(<!--faq-->).*?(<!--/faq-->)',lambda m:m[1]+faq_html(HOME_FAQ)+m[2],s,flags=re.S)
    f.write_text(s,encoding='utf-8',newline='\n')
    print('made', len(P), 'pages')
