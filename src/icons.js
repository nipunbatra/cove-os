const glyphs={
files:['#7cceff','#047aff','<path d="M50 0H0V100H39Q49 80 51 60H40Q42 27 61 0Z" fill="#fff" opacity=".92"/><path d="M27 26v10m44-10v10M19 59Q46 80 81 56M59 6Q42 28 40 55H52Q51 80 42 97" fill="none" stroke="#112945" stroke-width="4.4" stroke-linecap="round"/>'],
finch:['#fff','#dde6f2','<circle cx="50" cy="50" r="42" fill="#108df2"/><circle cx="50" cy="50" r="36" fill="none" stroke="white" stroke-dasharray="1 4.65" stroke-width="5"/><path d="M81 19 58 58 19 81 42 42Z" fill="#fff"/><path d="M81 19 58 58 42 42Z" fill="#f64948"/><circle cx="50" cy="50" r="3" fill="#36598a"/>'],
notes:['#fff','#e4e5e9','<path fill="#ffcc36" d="M0 0H100V29H0Z"/><path stroke="#dea422" stroke-width="2" stroke-dasharray="2 3" d="M0 23H100"/><path d="M0 49H100M0 68H100M0 87H100" stroke="#b5b8bd" stroke-width="1.6"/>'],
terminal:['#60646a','#1a1c20','<rect x="5" y="6" width="90" height="88" rx="17" fill="#13171b"/><path d="M20 25 39 42 20 59M46 61H71" stroke="#e3ece9" stroke-width="6" fill="none" stroke-linejoin="round"/>'],
calc:['#65686f','#393c42','<rect fill="#c3d5bd" x="11" y="10" width="78" height="22" rx="5"/>'+Array.from({length:12},(_,i)=>'<circle cx="'+(19+(i%4)*21)+'" cy="'+(46+Math.floor(i/4)*19)+'" r="8" fill="'+(i%4===3?'#ff9e24':'#f6f6f6')+'"/>').join('')],
paint:['#feaf4b','#ea4d48','<path d="M16 69L60 14L77 28L33 83L12 91Z" fill="#fff1c1"/><path d="M16 69L60 14L77 28L33 83Z" fill="#ffe176"/><path d="M19 88L12 91L13 82Z" fill="#2e3450"/><path d="M26 68L61 24" stroke="#cc893e" stroke-width="4"/><path d="M61 13Q72 2 83 13Q92 20 78 29Z" fill="#f9faff"/><path d="M41 86Q62 65 72 70Q80 75 65 85L88 78" stroke="white" fill="none" stroke-width="4" stroke-linecap="round"/>'],
settings:['#d7dce1','#7b818b','<circle cx="50" cy="50" r="41" fill="#434950"/><circle cx="50" cy="50" r="31" fill="none" stroke="#c8cdd6" stroke-width="16" stroke-dasharray="4.2 4.65"/><circle cx="50" cy="50" r="20" fill="none" stroke="#d6d9df" stroke-width="7"/><circle cx="50" cy="50" r="8" fill="#979daa"/>'],
trash:['#f7f9fb','#a6b4c7','<path d="M18 19H82L75 87H25Z" fill="#edf1f7" stroke="#8793a5" stroke-width="3"/><path d="M18 25H82M33 34l3 43M50 34V77M67 34 64 77" fill="none" stroke="#a2afbf" stroke-width="5"/>'],
folder:['#6ad7ff','#188aea','<path d="M0 30H100M0 35H100" stroke="white" stroke-opacity=".36" stroke-width="2"/>'],
doc:['#fff','#f4f4f5','<path d="M75 0V25H100" fill="#d1d7e1"/><path d="M18 36H79M18 49H79M18 62H79M18 75H60" stroke="#a4afbe" stroke-width="4"/>'],
cove:['#69e4ef','#2062cc','<path d="M-7 37Q49 86 105 24V105H0" fill="#fff"/><path d="M0 57Q51 101 100 45V100H0" fill="#124580"/><circle cx="35" cy="29" r="14" fill="#fff"/>']
}
function icon(id){
 const [a,b,shape]=glyphs[id],key='ic'+id
 return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+key+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><clipPath id="cut'+key+'">'+(id==='folder'?'<path d="M1 23Q1 14 9 14H36L47 24H92Q99 24 99 31V83Q99 90 91 90H9Q1 90 1 83Z"/>':id==='doc'?'<path d="M14 0H74L99 25V97H14Z"/>':'<rect width="100" height="100" rx="23"/>')+'</clipPath></defs><g clip-path="url(#cut'+key+')"><rect width="100" height="100" fill="url(#'+key+')"/>'+shape+'</g></svg>'
}
const art=id=>'<img draggable="false" alt="" class="art" src="data:image/svg+xml,'+encodeURIComponent(icon(id.split('_')[0])).replaceAll("'","%27")+'">'
const paths={search:'M16 10a6.6 6.6 0 1 1-13.2 0 6.6 6.6 0 1 1 13.2 0M14 15l7 7',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',left:'M15 4l-8 8 8 8',right:'M9 4l8 8-8 8',folder:'M2 6q0-2 2-2h6l2 3h9q1 0 1 2v10H2z',file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h8',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',new:'M14 4H4v16h16V10M11 13l2.7-.7L22 4l-2-2-8.3 8.3Z',plus:'M12 3v18M3 12h18',share:'M7 9H4v12h16V9h-3M12 15V2M7 7l5-5 5 5',home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',code:'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',toggle:'M6 4h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6ZM6 14h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6ZM7 7h.5M17 17h.5',undo:'M9 4 3 10l6 6M3 10h11q7 0 7 8',image:'M3 3h18v18H3ZM3 18l6-6 4 4 4-5 4 4M9 8h.1',download:'M12 2v13m-6-6 6 6 6-6M4 16v5h16v-5',moon:'M21 15A10 10 0 0 1 9 3 10 10 0 1 0 21 15Z',windows:'M2 4h13v12H2zM18 8h4v12H8v-1',close:'M6 6l12 12M6 18 18 6'}
const sym=id=>'<svg class="sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'
Object.assign(glyphs,{
 writer:['#ffba3c','#ff6508','<path fill="white" d="M18 78H81V83H18ZM27 68L32 53 71 14 83 26 44 65Z"/><path stroke="#ff8525" stroke-width="3" d="M31 52L45 66M63 21L76 34"/>'],
 sheets:['#6bdd77','#059747','<path fill="white" d="M14 79H86V83H14ZM18 48H30V73H18ZM36 31H48V73H36ZM54 40H66V73H54ZM72 16H84V73H72Z"/>'],
 calendar:['#fff','#f8f8fa','<text x="50" y="25" text-anchor="middle" font-family="Helvetica" font-weight="bold" font-size="17" fill="#f03834">'+new Date().toLocaleString('en-US',{month:'short'}).toUpperCase()+'</text><text x="50" y="81" text-anchor="middle" font-size="60" font-family="Helvetica" font-weight="300" fill="#222">'+new Date().getDate()+'</text>'],
 tasks:['#fff','#edeff2',[0,1,2].map(i=>'<circle cx="22" cy="'+(25+25*i)+'" r="7" fill="none" stroke="'+['#148dff','#ff9c14','#fb584d'][i]+'" stroke-width="3"/><path stroke="#bac3ca" stroke-width="3" d="M39 '+(25+25*i)+'H87"/>').join('')],
 clock:['#44464d','#16181c','<circle cx="50" cy="50" r="43" fill="#fff"/><circle cx="50" cy="50" r="37" stroke="#424247" stroke-dasharray="2 17.37" stroke-width="6" fill="none"/><path d="M34 33L50 50 74 21" stroke="#262b37" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M49 50L66 77" stroke="#ec6324" stroke-width="3"/>'],
 python:['#284f82','#162d51','<path d="M15 22L36 43 15 64M43 70H80" stroke="#8bcaff" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="70" cy="33" r="15" fill="#ffda54"/>'],
 launchpad:['#e0e6ed','#999ea8',Array.from({length:9},(_,i)=>'<rect x="'+(14+(i%3)*26)+'" y="'+(14+Math.floor(i/3)*26)+'" width="20" height="20" rx="5" fill="'+['#fe6156','#f5f7fc','#008aff','#18c567','#fff','#fc9b08','#6271fb','#f23968','#343948'][i]+'"/>').join('')]
})
Object.assign(paths,{clock:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 6v6l5 2',redo:'M15 4l6 6-6 6M21 10H10q-7 0-7 8',alignLeft:'M3 4H21M3 9H15M3 14H21M3 19H13',alignCenter:'M3 4H21M6 9H18M3 14H21M7 19H17',alignRight:'M3 4H21M9 9H21M3 14H21M11 19H21',fill:'M3 13 13 3l8 8-10 10zM3 3l9 9M2 21h20',eye:'M2 12Q12 -2 22 12Q12 26 2 12M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',more:'M5 12h.5M12 12h.5M19 12h.5',desk:'M2 4h20v13H2ZM12 17v4M7 21h10'})
Object.assign(glyphs,{
 viewer:['#56c1fa','#086dd9','<g transform="rotate(-9 50 50)"><rect x="11" y="13" width="71" height="67" rx="6" fill="#f7f9ff"/><path fill="#8bdaf4" d="M15 17h63v55H15Z"/><circle cx="61" cy="29" r="8" fill="#fff5be"/><path fill="#266194" d="M15 58 35 27 60 63 78 35V72H15Z"/><path fill="#368e92" d="M15 71 44 49 78 70v3H15Z"/></g><path stroke="#273648" stroke-linecap="round" stroke-width="9" d="M69 65 89 87"/><circle cx="56" cy="54" r="19" fill="#d5effc" fill-opacity=".57" stroke="white" stroke-width="5"/>'],
 player:['#3b4a68','#101729','<circle cx="50" cy="50" r="38" fill="#0b1328" stroke="#71d7ff" stroke-width="5"/><path d="M41 31L70 50 41 69Z" stroke="#f6fcff" fill="#f6fcff" stroke-linejoin="round" stroke-width="5"/>']
})
Object.assign(paths,{minus:'M4 12h16',fit:'M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5',rotate:'M4 10a8 8 0 1 1 0 5M3 4v6h6',sidebar:'M2 4h20v16H2ZM9 4v16M5 8h1M5 12h1',pdf:'M5 3h9l5 5v13H5ZM14 3v6h5M8 12h8M8 16h6',play:'M6 4l13 8-13 8z',pause:'M8 4v16M16 4v16',next:'M4 5l12 7-12 7zM19 5v14',previous:'M20 5L8 12l12 7zM5 5v14',loop:'M5 16a5 5 0 0 1 2-10h12l-3-3M19 6l-3 3M19 8a5 5 0 0 1-2 10H5l3-3M5 18l3 3',bell:'M3 17h18l-2-3V9a7 7 0 0 0-14 0v5ZM9 20q3 3 6 0',check:'M4 12l5 5L20 6',sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 2v2M2 12h2M12 20v2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',sliders:'M3 6H21M3 12H21M3 18H21M8 4v4M16 10v4M6 16v4'})
glyphs.browser=glyphs.finch
glyphs.finch=['#4fd4be','#1569a3','<path fill="none" d="M33 32L13 50 33 68M67 32L87 50 67 68M57 24L43 76" stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>']
Object.assign(paths,{globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c6 5 6 15 0 20-6-5-6-15 0-20',bookmark:'M5 3h14v18l-7-5-7 5z',external:'M14 3h7v7M21 3L10 14M10 5H4v15h15v-6',reload:'M20 9a8.5 8.5 0 1 0 0 7M20 3v6h-6'})
Object.assign(glyphs,{
 code:['#466ff7','#132d8f','<path d="M20 68L46 15H72L44 68Z" fill="#a6eaff"/><path fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" d="M31 38L13 52L31 66M69 38L87 52L69 66M58 29L42 75"/>'],
 photos:['#fff','#ededf2',Array.from({length:8},(_,i)=>'<ellipse cx="50" cy="27" rx="12.7" ry="22" transform="rotate('+i*45+' 50 50)" fill="hsl('+(i*45+24)+',87%,53%)" fill-opacity=".76"/>').join('')],
 stickies:['#fff691','#f1bb17','<path d="M15 25L81 16 90 82 23 89Z" fill="#ab712e44"/><path d="M14 16H85V68L66 84H14" fill="#fff496"/><path d="M66 84V68H85" fill="#ffc143"/><path d="M25 32H72M25 45H72M25 58H57" stroke="#cc943f" stroke-width="4" stroke-linecap="round"/>'],
 contacts:['#d8b994','#a4825d','<path fill="#e8d1bc" d="M0 0H88V100H0Z"/><path d="M12 3V97" stroke="#785332" stroke-width="2" stroke-dasharray="3 3"/><circle cx="49" cy="49" r="30" fill="#ac825e"/><circle cx="49" cy="40" r="11" fill="#eddfcd"/><path d="M30 68Q33 45 49 51Q65 45 68 68Q49 83 30 68Z" fill="#eddfcd"/><path d="M88 15H100V35H88" fill="#f57254"/><path d="M88 35H100V58H88" fill="#4a9aea"/><path d="M88 58H100V82H88" fill="#79bb68"/>'],
 monitor:['#424850','#141821','<rect x="6" y="6" width="88" height="88" fill="#192228" rx="16"/><path d="M10 32H90M10 50H90M10 68H90M32 10V90M50 10V90M68 10V90" stroke="#41515a"/><path d="M8 55H27L34 41 44 70 55 20 65 62 72 48 78 55H92" fill="none" stroke="#51ee9b" stroke-width="4" stroke-linejoin="round"/>']
})
Object.assign(paths,{
 files:'M6 7V3H16L21 8V17H17M3 7H12L16 11V21H3ZM11 8V12H15',
 console:'M3 4H21V20H3ZM7 9L10 12 7 15M13 15H17',
 branch:'M5 3V16Q5 20 9 20H12M5 7H12M13 4H21V10H13ZM13 17H21V23H13Z',
 panel:'M3 4H21V20H3ZM3 14H21',
 warning:'M12 3L22 20H2ZM12 9V13M12 16V16.5',
 up:'M5 14L12 7L19 14',down:'M5 10L12 17L19 10',
 heart:'M12 21L4 13C-3 5 7 0 12 6C17 0 27 5 20 13Z',
 pin:'M9 3H18L17 10 20 14H7L10 10ZM13 14V22',
 star:'M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
 link:'M10 14L14 10M9 7L12 4A5 5 0 0 1 20 12L17 15M15 17L12 20A5 5 0 0 1 4 12L7 9',
 sort:'M4 5H20M4 12H15M4 19H10M18 14L21 18 18 22',
 edit:'M4 16L16 4 20 8 8 20H4ZM14 6L18 10',
 stop:'M5 5H19V19H5Z',swap:'M4 7H20L16 3M20 17H4L8 21',
 stack:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17'
})
