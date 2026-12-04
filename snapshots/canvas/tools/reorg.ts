const p="/home/laniina/projects/notes/snapshots/canvas/project/canvas.json";
const j=JSON.parse(await Bun.file(p).text());
type Sec={title:string;files:string[]};
const S=(title:string,files:string)=>({title,files:files.split(/\s+/)});
const secs:Sec[]=[
 S("Phone · 1 Start & browse","PhoneLocked PhoneLibrary PhoneFolderList PhoneFolderTypes PhoneFolderTypesGallery PhoneFolderGallery PhoneSearch PhoneSettings"),
 S("Phone · 2 Write","PhoneNote PhoneNoteKeyboard PhoneNoteSelection PhoneNoteFormat PhoneNoteEmpty PhoneNoteInsert PhoneNoteTemplates"),
 S("Phone · 3 One note, any blocks","PhoneNoteMixed PhoneNoteGallery PhoneNoteSheetBlock PhoneNoteInk PhoneNotePass PhoneNoteDate PhoneNoteForm"),
 S("Phone · 3b Connect, organise and capture","PhoneNoteLinks PhoneGraph PhoneTags PhoneDbTable PhoneDbBoard PhoneDbCalendar PhoneDbGallery PhoneCapture"),
 S("Phone · 4 Details & history","PhoneDetails PhoneDetailsOutline PhoneDetailsPublishing"),
 S("Phone · 5 A notebook becomes a book (publish)","PhoneBookFolder PhoneBookSetup PhoneBookStructure PhoneBookCharacters PhoneMangaPages PhoneBookDisclosure PhonePublishCheck"),
 S("Phone · 6 Public: discover","PhoneDiscover PhoneBook PhoneBookToc PhoneAuthor PhoneShelf"),
 S("Phone · 7 Public: read, listen, discuss","PhoneReader PhoneListen PhoneComments PhoneReport"),
 S("iPad landscape · 1 Start & browse","IpadLocked IpadGallery IpadList IpadGalleryTypes IpadListTypes IpadSearch IpadSettings"),
 S("iPad landscape · 2 Write, one note","Tablet TabletMixed TabletDatabase TabletGraph"),
 S("iPad portrait · 1 Start & browse","IpadPortraitLocked PortraitLibrary IpadPortraitGallery IpadPortraitList IpadPortraitGalleryTypes IpadPortraitListTypes IpadPortraitSearch IpadPortraitSettings"),
 S("iPad portrait · 2 Write, one note","Portrait PortraitMixed PortraitDatabase PortraitGraph"),
 S("Android tablet · 1 Start & browse","AndroidLocked AndroidGallery AndroidList AndroidGalleryTypes AndroidListTypes AndroidSearch AndroidSettings"),
 S("Android tablet · 2 Write, one note","Android AndroidMixed AndroidDatabase AndroidGraph"),
  S("Foldable · Dual-screen (two panels, hinge)","DuoMixed DuoBook"),
  S("Foldable · Folding tablet (cover, inner, flex mode)","FoldCover FoldInner FoldInnerBook FoldFlex"),
 S("Desktop · 1 Start & browse","DesktopLocked DesktopGallery DesktopList DesktopGalleryTypes DesktopListTypes DesktopSearch DesktopSettings"),
 S("Desktop · 2 Write, one note","Main DesktopMixed DesktopDatabase DesktopGraph"),
 S("Website · Marketing pages","SiteHome SiteNotes SiteSecurity SitePublish SitePlatforms"),
 S("Website · Marketing (1706 browser, mobile)","SiteHomeWide SiteHomeMobile"),
 S("Web app · Books (1440 browser)","SiteDiscover SiteBook SiteAuthor SiteReader"),
 S("Web app · Books (1706 browser)","SiteDiscoverWide SiteDiscoverWideScrolled SiteBookWide SiteBookWideScrolled SiteAuthorWide SiteAuthorWideScrolled SiteReaderWide SiteReaderFlipEarlyWide SiteReaderFlipWide SiteReaderFlipLateWide"),
 S("Web app · Library, search, player and contents (1706 browser)","SiteLibraryWide SiteSearchWide SiteNowPlayingWide SiteReaderContentsWide"),
 S("Web app · Books (tablet browser)","SiteDiscoverTablet SiteBookTablet SiteAuthorTablet SiteReaderTablet SiteReaderFlipEarlyTablet SiteReaderFlipTablet SiteReaderFlipLateTablet"),
 S("Website · Public books (mobile)","SiteDiscoverMobile SiteBookMobile"),
 S("Brand · The logo","BrandDepth BrandLogo"),
 S("Brand · Every logo direction","BrandPad BrandBare BrandAllLogos BrandGoogleStyle LogoExplore"),
 S("Brand · The N that turns (identity, favicon, colour)","BrandMark BrandFavicon BrandColourType"),
 S("Brand · Turning page (the mark in the app today)","LogoSystem LogoConstruction"),
];
const all=secs.flatMap(s=>s.files.map(f=>f+".dc.html"));
const miss=Object.keys(j.boards).filter(k=>!all.includes(k)),extra=all.filter(k=>!j.boards[k]);
if(miss.length||extra.length||new Set(all).size!==all.length){console.log("MISSING",miss,"EXTRA",extra);process.exit(1)}
let y=0;const notes:any={t1:j.notes.t1};const noteOrder=["t1"];const order:string[]=[];
secs.forEach((s,i)=>{
 let x=0,maxH=0;
 for(const f of s.files){const k=f+".dc.html";const b=j.boards[k];b.x=x;b.y=y;x+=b.w+100;maxH=Math.max(maxH,b.h);order.push(k);}
 const id="sec"+i;notes[id]={kind:"title1",maxW:1100,text:s.title,w:240,x:0,y:y-110};noteOrder.push(id);
 y+=maxH+240;
});
j.notes=notes;j.noteOrder=noteOrder;j.order=order;
await Bun.write(p,JSON.stringify(j,null,2));
console.log("ok",order.length,"rows",secs.length,"height",y);
