#!/usr/bin/env python3
"""Check the static SEO contract locally, or crawl the deployed site with --live."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
BASE='https://victorodj.vercel.app'
NS={'sm':'http://www.sitemaps.org/schemas/sitemap/0.9','image':'http://www.google.com/schemas/sitemap-image/1.1'}

class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.meta={};self.canonical=[];self.title='';self.in_title=False;self.h1=0;self.ld=[];self.in_ld=False;self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta':
            key=a.get('name',a.get('property'))
            if key:self.meta.setdefault(key,[]).append(a.get('content',''))
        if tag=='link' and a.get('rel')=='canonical':self.canonical.append(a['href'])
        if tag=='title':self.in_title=True
        if tag=='h1':self.h1+=1
        if tag=='a' and a.get('href','').startswith('/'):self.links.append(a['href'])
        if tag=='script' and a.get('type')=='application/ld+json':self.in_ld=True;self.ld.append('')
    def handle_endtag(self,tag):
        if tag=='title':self.in_title=False
        if tag=='script':self.in_ld=False
    def handle_data(self,data):
        if self.in_title:self.title+=data
        if self.in_ld:self.ld[-1]+=data

def read_url(url):
    with urlopen(Request(url,headers={'User-Agent':'PortfolioSEOCheck/1.0'}),timeout=30) as response:
        return response.read(),response.headers,response.url

def check_page(source,url,allowed_paths,repo_paths):
    page=Page();page.feed(source)
    assert page.h1==1,(url,'expected one main heading')
    assert page.canonical==[url],(url,'canonical mismatch',page.canonical)
    assert page.title.strip() and len(page.title)<80,(url,'title')
    assert len(page.meta.get('description',[]))==1,(url,'description count')
    assert 60<len(page.meta['description'][0])<180,(url,'description length')
    assert page.meta.get('og:url')==[url],(url,'Open Graph URL')
    assert page.meta.get('og:image')==[BASE+'/assets/victorodj-cover-v4.jpg'],(url,'share cover changed')
    assert not re.search(r'\b(noindex|nofollow|none)\b',','.join(page.meta.get('robots',[])),re.I),(url,'indexing blocked')
    assert len(page.ld)==1,(url,'structured-data count')
    graph=json.loads(page.ld[0]);assert graph['@context']=='https://schema.org'
    entities={node['@id']:node for node in graph['@graph']}
    assert entities[BASE+'/#person']['name']=='Victor Akinkunmi'
    assert entities[url+'#webpage']['url']==url
    assert not {'Review','AggregateRating','LocalBusiness','SearchAction'}&{node['@type'] for node in graph['@graph']}
    for href in page.links:
        path=urlsplit(href).path.rstrip('/') or '/'
        assert path in allowed_paths or 'dist'+urlsplit(href).path in repo_paths,(url,'broken internal link',href)
    return page.title,page.meta['description'][0]

def main():
    args=argparse.ArgumentParser();args.add_argument('--live',action='store_true');args.add_argument('--asset-index',type=Path,help='Optional repository path inventory for a partial local checkout');options=args.parse_args();live=options.live
    files=sorted((ROOT/'dist').rglob('index.html'))
    paths={('/'+str(f.relative_to(ROOT/'dist').parent).replace('\\','/')).replace('/.','') or '/':f for f in files}
    paths={key if key!='' else '/':value for key,value in paths.items()}
    repo_paths=set(json.loads(options.asset_index.read_text())) if options.asset_index else set()
    repo_paths.update(str(p.relative_to(ROOT)) for p in (ROOT/'dist').rglob('*') if p.is_file())
    sitemap=(read_url(BASE+'/sitemap.xml')[0] if live else (ROOT/'dist/sitemap.xml').read_bytes())
    tree=ET.fromstring(sitemap)
    locations=[el.text for el in tree.findall('sm:url/sm:loc',NS)]
    expected={BASE+path for path in paths}
    assert len(locations)==len(expected) and set(locations)==expected,'Sitemap URLs do not match canonical pages'
    assert all(urlsplit(el.text).path.startswith('/assets/') for el in tree.findall('sm:url/image:image/image:loc',NS))
    for el in tree.findall('sm:url/image:image/image:loc',NS):assert 'dist'+urlsplit(el.text).path in repo_paths,el.text
    robots=(read_url(BASE+'/robots.txt')[0].decode() if live else (ROOT/'dist/robots.txt').read_text())
    parser=RobotFileParser();parser.parse(robots.splitlines())
    assert all(parser.can_fetch('Googlebot',url) for url in expected),'Googlebot cannot crawl all pages'
    assert 'Sitemap: '+BASE+'/sitemap.xml' in robots
    config=json.loads((ROOT/'vercel.json').read_text())
    assert config.get('trailingSlash') is False
    assert not any('noindex' in h['value'].lower() for rule in config['headers'] for h in rule['headers'])
    assert 'noindex' not in (ROOT/'dist/_headers').read_text().lower()
    def check(item):
        path,file=item;url=BASE+path
        if live:
            data,headers,final=read_url(url)
            assert final==url,(url,'unexpected redirect',final)
            assert 'noindex' not in headers.get('X-Robots-Tag','').lower(),(url,'HTTP noindex')
            source=data.decode()
        else:source=file.read_text()
        result=check_page(source,url,set(paths),repo_paths)
        return url,result
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,paths.items()))
    assert len({p[1][0] for p in results})==len(results),'Duplicate search titles'
    assert len({p[1][1] for p in results})==len(results),'Duplicate search descriptions'
    if live:
        for url in [BASE+'/does-not-exist-seo-check']:
            try:read_url(url)
            except HTTPError as error:assert error.code==404
            else:raise AssertionError('Missing pages must return 404')
        class NoRedirect(HTTPRedirectHandler):
            def redirect_request(self,*args,**kwargs):return None
        opener=build_opener(NoRedirect())
        checks=[(BASE+'/about/',BASE+'/about'),(BASE+'/index.html',BASE+'/'),(BASE+'/works/index.html',BASE+'/works'),('https://victor-portfolio-sage.vercel.app/works',BASE+'/works')]
        for source,target in checks:
            try:opener.open(source,timeout=30)
            except HTTPError as error:
                assert error.code in [301,308],(source,error.code)
                assert error.headers['Location']==target or BASE+error.headers['Location']==target,(source,error.headers['Location'])
            else:raise AssertionError(('Expected permanent canonical redirect',source))
        data,headers,_=read_url(BASE+'/assets/victorodj-cover-v4.jpg')
        assert headers.get_content_type()=='image/jpeg' and len(data)>10000
    print(('LIVE' if live else 'LOCAL')+f' SEO checks passed: {len(results)} indexable pages, unique titles/descriptions, valid JSON-LD, canonical URLs, sitemap, robots, internal links'+(', HTTP headers, redirects and 404s.' if live else '.'))

if __name__=='__main__':main()
