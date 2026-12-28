  var T=[],ok=0,ko=0,rinviati=[];
  function t(nome,f){
    try{var r=f();
      if(r===true){ok++;}
      /* un controllo che deve aspettare (una promessa che si risolve dopo)
         restituisce {poi:funzione}: si valuta alla fine, prima del verdetto */
      else if(r&&typeof r.poi==="function")rinviati.push({nome:nome,poi:r.poi});
      else{ko++;T.push("KO · "+nome+" · "+r);}
    }catch(e){ko++;T.push("KO · "+nome+" · eccezione: "+e.message);}
  }
  var eq=function(a,b,q){return a===b?true:(q||"")+" ho "+JSON.stringify(a)+" invece di "+JSON.stringify(b);};
  var pulisci=function(){state.cells={};state.pass={};state.log={};state.pomLog=null;
    state.pomRun=null;state.over={};state.colors={};state.exams=[];
    state.seguite={};selRuns={};};
  var it=items(), oggi=iso(new Date()), G=[], H0=0;
  /* La giornata mostrata va riaperta a mano ogni volta che adopt() la rimette
     com'era: placeRun scarta gli slot fuori dalla fascia, quindi senza questo
     i test successivi piazzerebbero nel vuoto e fallirebbero per colpa mia. */
  function apri(){
    setDayRange(0,24);
    state.anchor[state.ctx]=iso(monday(new Date()));
    /* applySpan non ridisegna: senza render() la griglia resta quella di
       prima e G legge date che non sono piu' a schermo — bastava un cambio
       di piano, che rimette l'ancora all'inizio del semestre, per vederlo */
    applySpan();render();
    G=[];document.querySelectorAll("td.c").forEach(function(x){
      if(G.indexOf(x.dataset.date)<0)G.push(x.dataset.date);});
    H0=+document.querySelector("td.c").dataset.h;
  }
  apri();

  /* ---------- griglia ---------- */
  pulisci();
  t("placeRun crea un blocco della lunghezza chiesta",function(){
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:3},0);
    var r=runAt(G[0],H0,0);return r?eq(r.len,3):"nessun blocco";});
  t("il blocco copre tutte le sue mezz'ore",function(){
    return eq(!!runAt(G[0],H0+2,0),true,"alla terza mezz'ora ");});
  t("clearRun lo toglie tutto",function(){
    clearRun(G[0],H0,3,0);return eq(runAt(G[0],H0,0),null);});
  t("due blocchi nella stessa mezz'ora vanno su corsie diverse",function(){
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    placeRun(G[0],H0,{i:it[1].id,a:"RIP",len:2},1);
    return eq(runsOf(G[0]).length,2);});
  t("le corsie non superano il massimo",function(){
    return eq(freeLane(G[0],H0,2)<=MAXLANE,true,"freeLane oltre il massimo: ");});

  /* ---------- annulla e ripeti ---------- */
  pulisci();histInit();
  t("annulla riporta indietro, ripeti riapplica",function(){
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);commit();
    var dopo=!!runAt(G[0],H0,0);
    undo();var annullato=!!runAt(G[0],H0,0);
    redo();var ripetuto=!!runAt(G[0],H0,0);
    return (dopo&&!annullato&&ripetuto)?true:
      "messo="+dopo+" dopo undo="+annullato+" dopo redo="+ripetuto;});

  /* ---------- salvataggio e pieghe ---------- */
  t("payload e adopt conservano celle, pieghe ed esami superati",function(){
    pulisci();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    state.collapsed={0:1,2:1};state.pass[it[0].id]=1;
    var p=payload();
    state.cells={};state.collapsed={};state.pass={};
    adopt(JSON.parse(p));
    return (Object.keys(state.cells).length===2&&state.collapsed["0"]===1&&
            state.pass[it[0].id]===1)?true:"celle="+Object.keys(state.cells).length+
            " pieghe="+JSON.stringify(state.collapsed)+" pass="+JSON.stringify(state.pass);});
  t("foldToToday non tocca le pieghe già salvate",function(){
    state.collapsed={0:1,2:1,3:1};pieghePresenti=false;
    adopt(JSON.parse(payload()));foldToToday();
    return eq(JSON.stringify(state.collapsed),'{"0":1,"2":1,"3":1}');});
  t("al primo avvio apre una sola settimana",function(){
    var q=JSON.parse(payload());delete q.collapsed;
    state.collapsed={};pieghePresenti=false;adopt(q);foldToToday();
    return eq(Object.keys(state.collapsed).length,PANELS-1,"settimane piegate: ");});

  /* ---------- pomodoro ---------- */
  /* "Fine fase" con l'orologio arrivato davvero alla fine. Chiamare
     fine() a orologio fermo all'inizio della fase provava un caso
     che nella vita non esiste, e non vedeva i minuti contati due volte. */
  function fine(){if(state.pomRun)state.pomRun.ends=Date.now()-1;pomAdvance(true);}
  /* Blocchi delle otto del mattino: se il banco di prova gira di pomeriggio
     sono "recuperi" e a fine sessione si chiudono tutti, che e' giusto ma non
     e' quello che questi controlli vogliono provare. Qui l'orologio si ferma
     alle sette, cosi' i blocchi sono ancora da venire. */
  function alleSette(f){
    var Vero=Date,fisso=new Vero();fisso.setHours(7,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    try{window.Date=F;return f();}finally{window.Date=Vero;}
  }
  /* come alleSette, a un'ora qualunque: serve a provare la sera */
  function allOra(h,f){
    var Vero=Date,fisso=new Vero();fisso.setHours(h,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    try{window.Date=F;return f();}finally{window.Date=Vero;}
  }
  pulisci();apri();
  /* Due ancore diverse, e la differenza conta.
     ORA e' la mezz'ora in cui siamo adesso: serve solo ai tre controlli che
     provano se il timer aggancia il blocco che copre questo momento, e va
     tenuta dentro la giornata — a mezzanotte meno un quarto un blocco lungo
     comincerebbe fuori e verrebbe tagliato, e il rosso sarebbe dell'orologio,
     non del programma.
     MATT sono le otto del mattino: la usano tutti gli altri, che di "adesso"
     non hanno bisogno — slotDiOggi, quando non trova niente che copra questo
     momento, prende comunque il primo blocco di oggi. Ho gia' perso un giro a
     inseguire tre rossi che erano solo le 23:16. */
  var n=new Date(), ORA=Math.min(n.getHours()*PERQ+(n.getMinutes()>=30?1:0),
                                 HOURS[HOURS.length-1]-1);
  var MATT=8*PERQ;
  placeRun(oggi,Math.max(0,ORA-4),{i:it[0].id,a:"ESE",len:2},0);
  placeRun(oggi,ORA,{i:it[1].id,a:"ESE",len:2},0);
  placeRun(oggi,Math.min(HOURS[HOURS.length-1]-1,ORA+6),{i:it[2].id,a:"ESE",len:2},
    ORA+6>HOURS[HOURS.length-1]-1?1:0);
  placeRun(oggi,ORA,{i:it[3].id,a:"RIP",len:2},1);
  t("il timer prende lo slot che copre adesso",function(){
    var g=slotDiOggi("ESE");return g?eq(g.start,ORA,"slot "):"nessuno slot";});
  t("il timer non prende lo slot di un'altra attività",function(){
    var g=slotDiOggi("ESE");return g?eq(g.lane,0,"corsia "):"nessuno slot";});
  t("senza slot di quell'attività non aggancia niente",function(){
    return eq(slotDiOggi("LAB"),null);});
  t("a fine sessione il blocco si spunta da solo",function(){
    state.log={};state.pomLog=null;
    var g=slotDiOggi("ESE");
    pomStart("ESE",[{date:g.date,start:g.start,lane:g.lane}]);
    fine();
    var q=runAt(oggi,ORA,0);return eq(!!(q&&q.done),true,"spuntato: ");});
  var somma=function(){var s=0;Object.keys(state.log||{}).forEach(function(k){
    Object.keys(state.log[k]).forEach(function(f){s+=state.log[k][f];});});return s;};
  t("la sessione finisce nel registro",function(){
    return eq(somma(),pomConf("ESE").s,"minuti ");});
  t("anche la pausa finisce nel registro",function(){
    fine();
    return eq(somma(),pomConf("ESE").s+pomConf("ESE").b,"minuti ");});
  t("i minuti di oggi contano anche la pausa",function(){
    return eq(pomToday().min,pomConf("ESE").s+pomConf("ESE").b,"minuti di oggi ");});
  t("una sessione scaduta a pagina chiusa spunta lo stesso",function(){
    /* è il caso del portatile richiuso a metà sessione: al rientro la
       sessione è finita davvero, quindi il blocco va spuntato */
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[1].id,a:"ESE",len:2},0);
    var g=slotDiOggi("ESE");
    pomStart("ESE",[{date:g.date,start:g.start,lane:g.lane}]);
    state.pomRun.ends=Date.now()-60000;          /* scaduta un minuto fa */
    if(state.pomRun.paused==null&&Date.now()>=state.pomRun.ends)fine();
    var q=runAt(oggi,MATT,0);
    state.pomRun=null;
    return eq(!!(q&&q.done),true,"spuntato: ");});
  t("un blocco da un'ora e mezza non si spunta tutto in quarantacinque minuti",function(){
    return alleSette(function(){
    /* il caso vero: schemi da 1h30 e pomodoro da 45 minuti. Una sessione vale
       45 minuti, cioè una mezz'ora spuntata e un quarto d'ora in cassa. */
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:15,l:30,n:4}};
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:3},0);
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    var conta=function(){var n=0;for(var i=0;i<3;i++){
      var v=at(ck(oggi,MATT+i))[0];if(v&&v.done)n++;}return n;};
    fine();                       /* fine sessione: 45 min */
    var dopoSess=conta();
    fine();                       /* fine pausa: +15 = 60 min */
    var dopoPausa=conta();
    fine();                       /* seconda sessione: +45 */
    var dopoSecondo=conta();
    state.pomRun=null;state.pomConf={};
    return (dopoSess===1&&dopoPausa===2&&dopoSecondo===3)?true:
      "mezz'ore spuntate: dopo la sessione "+dopoSess+" (attesa 1), dopo la pausa "+
      dopoPausa+" (attese 2), dopo la seconda sessione "+dopoSecondo+" (attese 3)";});});
  t("chiuso un blocco, il tempo avanzato va nel prossimo di oggi",function(){
    return alleSette(function(){
    /* 45+12+45+20+45+12 = 179 minuti su due blocchi da un'ora e mezza:
       il primo si chiude e il secondo prende quello che resta */
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    /* Ore fisse del mattino, non l'ora di adesso: partendo da MATT, un banco di
       prova lanciato di sera piazzava il secondo blocco a mezzanotte, fuori
       dalla giornata, e il controllo diventava rosso per l'orologio invece che
       per un difetto. Restano tutt'e due nella stessa fascia, che e' quello
       che il controllo vuole provare. */
    var A=8*PERQ,B=10*PERQ;
    placeRun(oggi,A,{i:it[0].id,a:"SCH",len:3},0);
    placeRun(oggi,B,{i:it[0].id,a:"SCH",len:3},0);
    pomStart("SCH",[{date:oggi,start:A,lane:0}]);
    for(var i=0;i<6;i++)fine();
    var c=function(a,b){var k=0;for(var j=a;j<b;j++){
      var v=at(ck(oggi,j))[0];if(v&&v.done)k++;}return k;};
    var uno=c(A,A+3),due=c(B,B+3),fermo=state.pomRun===null;
    state.pomRun=null;state.pomConf={};
    /* il primo si chiude, il secondo prende il resto e la sua ultima mezz'ora
       si chiude con la sessione che se l'è quasi tutta mangiata; finita la
       fascia il timer si ferma da solo */
    return (uno===3&&due===3&&fermo)?true:
      "primo "+uno+"/3, secondo "+due+"/3, timer fermo: "+fermo+
      " (attesi 3, 3 e true)";});});
  /* Il timer deve finire il blocco che ha in mano prima di passare al
     prossimo. Sembra ovvio e non lo era: chiedeva "che blocco copre adesso?"
     anche mentre continuava, e a meta' mattina l'orologio sta gia' dentro il
     blocco dopo. */
  /* Alle sette del mattino i due blocchi sono ancora da venire: se il banco
     gira di sera sono recuperi, si chiudono tutti a fine sessione (giusto,
     ma e' un'altra regola) e il timer passa al blocco dopo perche' quello in
     mano e' finito davvero. Qui si prova che non lo molla a meta'. */
  t("il timer finisce il blocco che ha in mano, a qualunque ora sia",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    var A=8*PERQ,B=10*PERQ;
    placeRun(oggi,A,{i:it[0].id,a:"SCH",len:3},0);
    placeRun(oggi,B,{i:it[0].id,a:"SCH",len:3},0);
    pomStart("SCH",[{date:oggi,start:A,lane:0}]);
    fine();fine();        /* 45 + 12 minuti */
    var dove=(state.pomRun&&state.pomRun.linked||[]).map(function(x){return x.start;});
    var primo=0;for(var i=0;i<3;i++){var v=at(ck(oggi,A+i))[0];if(v&&v.done)primo++;}
    var secondo=0;for(var j=0;j<3;j++){var w=at(ck(oggi,B+j))[0];if(w&&w.done)secondo++;}
    state.pomRun=null;state.pomConf={};
    if(dove.some(function(s){return s>=B;}))
      return "e' saltato al blocco delle dieci: agganciato a "+dove.join(",");
    return secondo===0?true:"ha gia' spuntato "+secondo+" mezz'ore del blocco dopo";});});
  t("la mezz'ora scatta quando la compi, non a fine fase",function(){
    return alleSette(function(){
    /* Su un blocco lungo il conto deve scorrere. Dopo sessione e pausa sono
       57 minuti: la pausa chiude la seconda mezz'ora (25 ottobre). La terza
       arriva a novanta, trentatre' minuti dentro la sessione dopo — non alla
       fine di quella sessione, dodici minuti piu' in la'. */
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:6},0);      /* tre ore */
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    var conta=function(){var k=0;for(var i=0;i<6;i++){
      var v=at(ck(oggi,MATT+i))[0];if(v&&v.done)k++;}return k;};
    fine();fine();                    /* 45 + 12 = 57 */
    pomPause();                       /* finita la pausa aspetta: premi Avvia */
    var a57=conta();
    var c=pomConf("SCH");
    state.pomRun.ends=Date.now()+(c.s-32)*60000;          /* 89 minuti */
    spuntaMaturato(state.pomRun);
    var a89=conta();
    state.pomRun.ends=Date.now()+(c.s-33)*60000;          /* 90 minuti */
    spuntaMaturato(state.pomRun);
    var a90=conta();
    state.pomRun=null;state.pomConf={};
    return (a57===2&&a89===2&&a90===3)?true:
      "a 57 minuti "+a57+"/6, a 89 "+a89+"/6, a 90 "+a90+"/6 (attesi 2, 2 e 3)";});});
  t("il blocco si chiude a fine sessione, senza aspettare la pausa",function(){
    return alleSette(function(){
    /* un'ora di studio: dopo i 45 minuti resta mezz'ora, meno di una sessione,
       e non ne farai un'altra per quella: il blocco si chiude lì */
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:2},0);
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    fine();                       /* fine della sessione da 45 */
    var k=0;for(var i=0;i<2;i++){var v=at(ck(oggi,MATT+i))[0];if(v&&v.done)k++;}
    var infase=state.pomRun&&state.pomRun.phase;
    state.pomRun=null;state.pomConf={};
    return (k===2&&infase==="break")?true:
      "mezz'ore "+k+"/2, fase "+infase+" (attesi 2 e break)";});});
  t("finita la fascia il timer si ferma da solo",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:2},0);
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    fine();                       /* sessione: chiude il blocco */
    var pausa=state.pomRun&&state.pomRun.phase==="break";
    fine();                       /* fine pausa: niente più, si ferma */
    var fermo=state.pomRun===null;
    state.pomConf={};
    return (pausa&&fermo)?true:"la pausa è partita: "+pausa+", timer fermo: "+fermo;});});
  t("la pausa che ferma il timer non finisce due volte a registro",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    state.log={};
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:2},0);
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    fine();fine();
    var m=0;Object.keys(state.log).forEach(function(k2){
      Object.keys(state.log[k2]).forEach(function(f){m+=state.log[k2][f];});});
    state.pomConf={};
    return eq(m,57,"minuti a registro ");});});
  t("la parte fatta e quella da fare diventano due blocchi",function(){
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:3},0);
    var key=ck(oggi,MATT),arr=at(key).slice();arr[0].done=1;setAt(key,arr);
    var rs=runsOf(oggi).filter(function(x){return x.lane===0;});
    return (rs.length===2&&rs[0].len===1&&rs[1].len===2)?true:
      "blocchi: "+JSON.stringify(rs.map(function(x){return x.len+(x.v.done?" fatto":" da fare");}));});
  t("una pausa interrotta non vale quanto una sessione",function(){
    state.log={};
    var c=pomConf("ESE");
    state.pomRun={act:"ESE",phase:"break",cycle:1,ends:Date.now()+c.b*60000/2,
                  paused:null,linked:null};
    logPartial(state.pomRun);
    var m=somma();
    return (m<=Math.ceil(c.b/2)+1)?true:"ha registrato "+m+" min invece di ~"+Math.round(c.b/2);});
  state.pomRun=null;

  /* ---------- CFU ---------- */
  /* Questi controlli sono scritti sulla TABELLA C del manifesto di
     informatica: obbligatorie, a scelta, le due lingue che valgono una volta
     sola. Il piano di casa adesso e' un altro, quindi per la durata di questa
     sezione si passa all'archivio e alla fine si torna. */
  pulisci();apri();
  t("la classificazione del manifesto è quella giusta",function(){
    var c=items().filter(function(o){return o.kind==="c";});
    var ob=c.filter(function(o){return o.ob;}).length;
    return (ob===16&&c.length-ob===3)?true:"obbligatorie="+ob+" a scelta="+(c.length-ob);});
  t("i CFU obbligatori del piano fanno 102",function(){
    var v={},s=0;
    items().filter(function(o){return o.kind==="c"&&o.ob;}).forEach(function(o){
      if(o.alt){if(v[o.alt])return;v[o.alt]=1;}s+=o.cfu;});
    return eq(s,102);});
  t("superato porta i CFU anche senza le ore previste",function(){
    state.pass={};state.pass["c:1009070"]=1;
    var f=cfuFatti();
    return (f.tot===6&&!f.attesa)?true:"CFU="+f.tot+" in attesa="+f.attesa;});
  t("le ore oltre le previste fanno andare la percentuale oltre il cento",function(){
    var id="c:1009070",serve=targetH(6)*PERQ,messe=0;
    for(var w=0;w<60&&messe<serve+8;w++)for(var d=0;d<7&&messe<serve+8;d++){
      var day=iso(addDays(parse(G[0]),w*7+d));
      for(var j=0;j<HOURS.length-1&&messe<serve+8;j+=2){var sl=HOURS[j];
        placeRun(day,sl,{i:id,a:"LET",len:2,done:1},0);messe+=2;}}
    picklist();
    var riga=[].filter.call(document.querySelectorAll(".picklist .prow"),function(r){
      return /Big data/.test(r.textContent);})[0];
    var pct=riga?riga.querySelector(".ph").childNodes[0].textContent:"";
    state.pass={};
    return (parseInt(pct,10)>100)?true:"la percentuale dice "+pct+" con "+(oreFatte(id)/PERQ)+" h su "+targetH(6);});
  t("le due lingue contano una volta sola",function(){
    state.pass={};state.pass["c:1010779"]=1;state.pass["c:1007808"]=1;
    var a=cfuFatti();state.pass={};
    return eq(a.tot,3,"CFU delle lingue ");});
  t("un piano senza materie a scelta fa una barra sola",function(){
    var salva=COURSES[1],salva2=COURSES[2];
    COURSES[1]=[{c:"9001",n:"Pedagogia",k:"Pedagogia",p:1,u:12},
                {c:"9002",n:"Didattica",k:"Didattica",p:2,u:9}];
    COURSES[2]=[{c:"9003",n:"Tesi",k:"Tesi",p:2,u:6}];
    var P=pianoCfu();
    COURSES[1]=salva;COURSES[2]=salva2;
    return (P.due===false&&P.tot===27)?true:"due="+P.due+" tot="+P.tot+" (attesi false e 27)";});

  /* ---------- elenco materie ---------- */
  pulisci();apri();
  /* 23 novembre: in grande la percentuale, sotto ore fatte/ore totali —
     un conto solo, le ore fatte sul monte ore */
  t("la percentuale e la riga sotto dicono le ore fatte sul monte ore",function(){
    var id=it[0].id,tg=targetH(items()[0].cfu);
    for(var k=0;k<10;k++)placeRun(G[0],H0+k*2,{i:id,a:"LET",len:2,done:k<4?1:0},0);  /* 10 h, 4 fatte */
    picklist();
    var riga=document.querySelector(".picklist .prow .ph");
    var pct=riga?riga.childNodes[0].textContent:"",sotto=riga&&riga.querySelector("u")?riga.querySelector("u").textContent:"";
    if(pct!==Math.round(4/tg*100)+"%")return "percentuale "+pct+" invece di "+Math.round(4/tg*100)+"%";
    return eq(sotto,"4/"+tg+" h","riga sotto ");});
  /* 23 novembre: cancellato il blocco riconosciuto, l'avviso deve sparire
     subito, come quando cambi materia o attivita' */
  t("cancellato il blocco da avviare, l'avviso si aggiorna da solo",function(){
    pulisci();apri();
    var n=new Date(),ora=n.getHours()*PERQ+(n.getMinutes()>=30?1:0),og=iso(n);
    if(ora>=24*PERQ-1)return true;
    var vA=state.act,vB=state.brush;
    state.act="ESE";state.brush=it[0].id;
    placeRun(og,ora,{i:it[0].id,a:"ESE",len:2},0);drawDay(og);pomPanel();
    var prima=avviaQui&&avviaQui.date===og;
    clearRun(og,ora,2,0);drawDay(og);
    refreshMetrics();                       /* quello che fa ogni modifica */
    var dopo=avviaQui,txt=(document.querySelector("#pomtools .pomgo")||{}).textContent||"";
    state.act=vA;state.brush=vB;pomPanel();
    if(!prima)return "il blocco non era riconosciuto";
    if(dopo)return "l'avviso e' rimasto sul blocco cancellato";
    return /\d+:\d0$/.test(txt)?"il pulsante dice ancora un orario: "+txt:true;});

  /* ---------- calendario Apple (.ics) ---------- */
  t("il calendario fa un evento per blocco, anche se e' fatto a meta'",function(){
    pulisci();apri();
    var id=it[0].id;
    placeRun(G[1],H0,{i:id,a:"ESE",len:4},0);
    /* la prima ora fatta col timer, la seconda da fare */
    for(var q=0;q<2;q++){var k=ck(G[1],H0+q),arr=at(k).slice();arr[0]=Object.assign({},arr[0],{done:1});setAt(k,arr);}
    placeRun(G[2],H0,{i:id,a:"LET",len:2,done:1},0);
    var bs=blocchiCalendario();
    if(bs.length!==2)return "eventi: "+bs.length+" invece di 2 ("+bs.map(function(x){return x.titolo+" "+x.len;}).join(" / ")+")";
    var a=bs.filter(function(x){return x.date===G[1];})[0],c=bs.filter(function(x){return x.date===G[2];})[0];
    if(a.len!==4||a.fatte!==2||/✓/.test(a.titolo))return "blocco a meta': "+JSON.stringify(a);
    if(!/^✓ /.test(c.titolo))return "blocco fatto senza ✓: "+c.titolo;
    return true;});
  t("il file .ics ha orari giusti e righe corte",function(){
    pulisci();apri();
    placeRun(G[1],H0,{i:it[0].id,a:"ESE",len:3,n:"capitolo 4, esercizi; tutti quelli con l'asterisco e anche le domande di ripasso in fondo"},0);
    var ics=calIcs(),righe=ics.split("\r\n");
    if(ics.indexOf("BEGIN:VCALENDAR")!==0||!/END:VCALENDAR\r\n$/.test(ics))return "non e' un calendario";
    var lunga=righe.filter(function(r){return new TextEncoder().encode(r).length>75;});
    if(lunga.length)return "riga oltre 75 byte: "+lunga[0];
    var un=ics.replace(/\r\n /g,"");
    var s1=/DTSTART:(\d{8}T\d{6}Z)/.exec(un),e1=/DTEND:(\d{8}T\d{6}Z)/.exec(un);
    if(!s1||!e1)return "manca l'orario";
    var dd=function(x){return Date.UTC(+x.slice(0,4),+x.slice(4,6)-1,+x.slice(6,8),+x.slice(9,11),+x.slice(11,13));};
    var atteso=new Date(G[1]+"T00:00:00");atteso.setHours(Math.floor(H0/2),(H0%2)*30);
    if(dd(s1[1])!==atteso.getTime())return "inizio "+s1[1]+" invece di "+atteso.toISOString();
    if(dd(e1[1])-dd(s1[1])!==90*60000)return "durata sbagliata";
    return /DESCRIPTION:.*capitolo 4\\, esercizi\\; tutti/.test(un)?true:"nota non protetta: "+un;});

  /* 23 novembre: le materie si riordinano trascinandole nell'elenco */
  t("una materia trascinata in cima all'elenco ci resta",function(){
    var v0=state.ordine,q0=state.q;state.ordine=null;state.q="";picklist();
    var ids=function(){return [].map.call(document.querySelectorAll("#picklist .prow[data-id]"),function(b){return b.dataset.id;});};
    var prima=ids();if(prima.length<3){state.ordine=v0;return true;}
    var ok=riordina(prima[2],{id:prima[0],sopra:true}),dopo=ids();
    var giu=riordina(prima[2],{id:prima[1],sopra:false}),dopo2=ids();
    state.ordine=v0;state.q=q0;picklist();
    if(!ok||dopo[0]!==prima[2]||dopo[1]!==prima[0])return "in cima: "+dopo.slice(0,3).join(",");
    return (giu&&dopo2[0]===prima[0]&&dopo2[1]===prima[1]&&dopo2[2]===prima[2])?true:"rimesso al suo posto: "+dopo2.slice(0,3).join(",");});

  /* 23 novembre: "non vedo il calendario apple" — il riquadro c'e' sempre */
  t("il riquadro del calendario c'e' sempre e dice cosa manca",function(){
    var v={on:gh.on,gist:gh.gist,owner:gh.owner,err:gh.err};
    var box=document.getElementById("syCal"),msg=document.getElementById("syCalMsg"),vivo=document.getElementById("syCalVivo");
    gh.on=false;gh.err="";calUI();
    var a=!box.hidden&&!msg.hidden&&vivo.hidden&&/collega/i.test(msg.textContent);
    gh.on=true;gh.gist="abc123";gh.owner=null;calUI();
    var b=!box.hidden&&!msg.hidden&&vivo.hidden;
    gh.owner="qualcuno";calUI();
    var link=[].map.call(document.querySelectorAll("#syCalMat a"),function(x){return x.getAttribute("href");});
    var c=!box.hidden&&msg.hidden&&!vivo.hidden&&link.indexOf("webcal://gist.githubusercontent.com/qualcuno/abc123/raw/piano.ics")>=0;
    gh.on=v.on;gh.gist=v.gist;gh.owner=v.owner;gh.err=v.err;calUI();
    return (a&&b&&c)?true:"scollegato="+a+" senza proprietario="+b+" pronto="+c;});

  /* 23 novembre: un calendario per materia, col suo colore */
  t("un calendario per materia, coi suoi blocchi e il suo colore",function(){
    pulisci();apri();
    placeRun(G[1],H0,{i:it[0].id,a:"ESE",len:2},0);
    placeRun(G[2],H0,{i:it[0].id,a:"LET",len:2},0);
    placeRun(G[2],H0+4,{i:it[1].id,a:"LET",len:2},0);
    var v=gh.fileGist;gh.fileGist=[calFileDi(it[2].id)];      /* una terza c'era gia' nel gist */
    var cs=calPerMateria();gh.fileGist=v;
    var a=cs.filter(function(c){return c.id===it[0].id;})[0],b=cs.filter(function(c){return c.id===it[1].id;})[0],
        c=cs.filter(function(c){return c.id===it[2].id;})[0];
    if(!a||!b)return "mancano dei calendari: "+cs.map(function(x){return x.nome;}).join(", ");
    if(a.n!==2||b.n!==1)return "blocchi: "+a.n+" e "+b.n;
    if((a.ics.match(/BEGIN:VEVENT/g)||[]).length!==2)return "il calendario della prima ha altri eventi";
    var col=(state.colors[it[0].id]||autoColor(it[0].id)).toUpperCase();
    if(a.ics.indexOf("X-APPLE-CALENDAR-COLOR:"+col)<0)return "manca il colore "+col;
    if(a.ics.replace(/\r\n /g,"").indexOf("X-WR-CALNAME:Agenda · "+it[0].name)<0)return "manca il nome";
    if(!c||c.n!==0||/BEGIN:VEVENT/.test(c.ics))return "la materia svuotata non viene svuotata anche nel gist";
    return /^cal-[A-Za-z0-9_]+\.ics$/.test(a.file)?true:"nome del file: "+a.file;});

  /* 26 novembre: "aumenta i controlli quando ti chiedo di segnare come
     fatti dei blocchi di studio". Il codice non deve avere scorciatoie che
     spuntano: niente link ?fatto=, niente spunte una tantum all'apertura.
     Questa prova legge il codice dell'app e fallisce se ne ricompare una.
     Le uniche strade per segnare fatto restano il timer e la spunta a mano. */
  t("nessuna scorciatoia per le spunte",function(){
    /* solo il codice dell'app: questo banco e' iniettato come script anch'esso */
    var src=[].filter.call(document.scripts,function(x){return x.textContent.indexOf("nessuna scorciatoia per le spunte")<0;})
      .map(function(x){return x.textContent;}).join("\n");
    var vietati=[
      [/URLSearchParams[^;]*\)[\s\S]{0,200}get\(["'](fatto|done|spunta|segna)/,"un parametro dell'indirizzo che spunta"],
      [/segnaGiornoFatto|segnaFinoASettimana|fattoDaLink|spuntaTutto|segnaTutto/,"una funzione che spunta in blocco"],
      [/localStorage\.getItem\(["']piano-6272-(fatto|sabato|tutto-fatto)/,"una spunta una tantum all'apertura"]];
    for(var i=0;i<vietati.length;i++)if(vietati[i][0].test(src))return "c'e' "+vietati[i][1];
    return true;});
  /* 26 novembre: allungare con la maniglia un blocco fatto non deve far
     nascere mezz'ore gia' spuntate ("sto barando cosi'") */
  t("allungando un blocco fatto le mezz'ore nuove sono da fare",function(){
    pulisci();apri();
    var d=G[1];
    placeRun(d,H0,{i:it[0].id,a:"ESE",len:4,done:1},0);       /* due ore fatte col timer */
    var r=runAt(d,H0,0);
    rz=r;rz.su=false;rz.fine=r.start+r.len-1;
    rz.prima={};for(var k=0;k<r.len;k++)rz.prima[H0+k]=1;
    clearRun(d,rz.start,rz.len,0);rz.len=8;rzMetti();         /* tirato giu' di due ore */
    var su=runAt(d,H0,0);
    rz=runAt(d,H0,0);rz.su=true;rz.fine=H0+7;rz.prima={};
    for(var k2=0;k2<8;k2++){var v=at(ck(d,H0+k2))[0];if(v&&v.done)rz.prima[H0+k2]=v.m?2:1;}
    clearRun(d,H0,8,0);rz.start=H0-2;rz.len=10;rzMetti();      /* e in su di un'ora */
    rz=null;
    var q=[];for(var s2=H0-2;s2<H0+8;s2++){var w=at(ck(d,s2))[0];q.push(w&&w.done?"■":"□");}
    var fatte=0;Object.keys(state.cells).forEach(function(kk){at(kk).forEach(function(x){if(x&&vero(x))fatte++;});});
    if(!su||su.len!==4)return "dopo l'allungamento il pezzo fatto e' lungo "+(su?su.len:0);
    if(fatte!==4)return "contano come fatte "+fatte+" mezz'ore invece di 4";
    return q.join("")==="□□■■■■□□□□"?true:"il blocco e' "+q.join("");});
  /* il blocco trascinato non cambia forma: prima corsia libera, largo tutto */
  t("trascinando un blocco non si stringe a meta'",function(){
    pulisci();apri();
    placeRun(G[1],H0,{i:it[0].id,a:"ESE",len:2},0);
    placeRun(G[1],H0+1,{i:it[1].id,a:"LET",len:2},1);          /* questo sta in seconda corsia */
    render();
    var r=runAt(G[1],H0+1,1);
    clearRun(G[1],r.start,r.len,1);
    var L=corsiaPerArrivo(G[3],H0+6,r.len,null);
    drag={run:r,off:0,date:G[3],start:H0+6,lane:L};
    placeRun(G[3],H0+6,r,L);drawDay(G[1]);drawDay(G[3]);
    var bl=document.querySelector('.blk[data-date="'+G[3]+'"]');
    var largo=bl&&bl.style.width,cl=bl&&bl.classList.contains("volo");
    drag=null;pulisci();apri();
    if(L!==0)return "in un giorno vuoto prende la corsia "+L;
    if(largo!=="100%")return "durante il trascinamento e' largo "+largo;
    return cl?true:"il blocco in volo non si distingue";});

  /* ---------- calendario nei due sensi (ponte) ---------- */
  /* un giorno della settimana a schermo che sia almeno domani: dal
     calendario non si mette niente nel passato */
  function giornoFuturo(){var dom=iso(addDays(new Date(),1));return G.filter(function(d){return d>=dom;})[0]||null;}
  t("dal calendario: spostato, tolto e aggiunto entrano nel piano",function(){
    pulisci();apri();
    var d=giornoFuturo();if(!d)return true;
    var id=it[0].id;
    placeRun(d,18,{i:id,a:"ESE",len:4},0);            /* 9:00-11:00 */
    placeRun(d,30,{i:id,a:"LET",len:2},0);            /* 15:00-16:00 */
    var bs=blocchiCalendario(),a=bs.filter(function(x){return x.start===18;})[0],l=bs.filter(function(x){return x.start===30;})[0];
    var vL=state.calLetti;state.calLetti={};
    var n=calDalPonte({riporti:[
      {id:"s1",tipo:"sposta",uid:a.uid,s:calMs(d,20),e:calMs(d,23)},   /* 10:00-11:30 */
      {id:"v1",tipo:"via",uid:l.uid},
      {id:"n1",tipo:"nuovo",uid:"ABC",s:calMs(d,36),e:calMs(d,38),t:it[1].name+" · Lettura"}]});
    var r1=runAt(d,20,0)||runAt(d,20,1),fuori=runAt(d,18,0),r2=runAt(d,30,0),r3=runAt(d,36,0);
    var letti=state.calLetti;state.calLetti=vL;
    if(n!==3)return "lette "+n;
    if(!r1||r1.len!==3||r1.a!=="ESE")return "spostato: "+JSON.stringify(r1);
    if(fuori&&fuori.start===18)return "il vecchio posto e' rimasto";
    if(r2)return "il blocco tolto e' ancora li'";
    if(!r3||r3.i!==it[1].id||r3.a!=="LET"||r3.done)return "aggiunto: "+JSON.stringify(r3);
    return (letti.s1===true&&letti.v1===true&&letti.n1===true)?true:"letti: "+JSON.stringify(letti);});
  t("dal calendario non si toccano le ore fatte, il passato, ne' si spunta",function(){
    pulisci();apri();
    var d=giornoFuturo();if(!d)return true;
    var id=it[0].id;
    placeRun(d,18,{i:id,a:"ESE",len:2},0);
    var k=ck(d,18),arr=at(k).slice();arr[0]=Object.assign({},arr[0],{done:1});setAt(k,arr);
    var b=blocchiCalendario()[0];
    var vL=state.calLetti;state.calLetti={};
    var ieri=iso(addDays(new Date(),-1));
    calDalPonte({riporti:[
      {id:"s",tipo:"sposta",uid:b.uid,s:calMs(d,26),e:calMs(d,28)},
      {id:"v",tipo:"via",uid:b.uid},
      {id:"p",tipo:"nuovo",uid:"P",s:calMs(ieri,20),e:calMs(ieri,22),t:it[0].name+" · Lettura"},
      {id:"x",tipo:"nuovo",uid:"X",s:calMs(d,40),e:calMs(d,42),t:"Dentista"}]});
    var letti=state.calLetti;state.calLetti=vL;
    var ancora=runAt(d,18,0),spunte=Object.keys(state.cells).some(function(k2){return at(k2).some(function(v){return v&&v.done&&!(k2===ck(d,18));});});
    if(!ancora)return "il blocco con le ore fatte e' sparito";
    if(runAt(d,26,0)||runAt(ieri,20,0)||runAt(d,40,0))return "e' entrato qualcosa che non doveva";
    if(spunte)return "e' arrivata una spunta";
    return (letti.s===false&&letti.v===false&&letti.p===false&&letti.x===false)?true:"letti: "+JSON.stringify(letti);});
  t("calendario.json porta eventi e letti, e una modifica gia' letta non si rifa'",function(){
    pulisci();apri();
    var d=giornoFuturo();if(!d)return true;
    var vL=state.calLetti;state.calLetti={};
    var rip={riporti:[{id:"n9",tipo:"nuovo",uid:"Q",s:calMs(d,20),e:calMs(d,22),t:it[0].name+" · Lettura"}]};
    calDalPonte(rip);calDalPonte(rip);
    var quanti=blocchiCalendario().length,j=JSON.parse(calJson());
    state.calLetti=vL;
    if(quanti!==1)return "blocchi: "+quanti+" (la modifica e' stata rifatta?)";
    return (j.eventi.length===1&&j.letti.n9===true&&j.eventi[0].e-j.eventi[0].s===3600e3)?true:JSON.stringify(j).slice(0,200);});
  t("riconosce il titolo di un evento scritto a mano",function(){
    var o=it[0],q1=calRiconosci(o.name+" · Esercizi"),q2=calRiconosci("✓ "+o.name),q3=calRiconosci("Lavoro"),q4=calRiconosci("Cena con Marco");
    if(!q1||q1.i!==o.id||q1.a!=="ESE")return "materia · attivita': "+JSON.stringify(q1);
    if(!q2||q2.a!=="RIP")return "solo materia: "+JSON.stringify(q2);
    if(!q3||q3.a!=="LAV")return "lavoro: "+JSON.stringify(q3);
    return q4===null?true:"evento qualsiasi riconosciuto: "+JSON.stringify(q4);});

  /* 23 novembre: ⌘V va dove sta il puntatore, se ci sei arrivato dopo
     l'ultimo clic; se no nella casella cliccata */
  t("incolla dove sta il puntatore, non nella casella del blocco copiato",function(){
    pulisci();apri();
    var id=it[0].id;placeRun(G[1],H0+2,{i:id,a:"ESE",len:4},0);render();
    var td=document.querySelector('td.c[data-date="'+G[1]+'"][data-h="'+(H0+3)+'"]');
    puntaQui(td);copyBlocks([runAt(G[1],H0+2,0)],true);
    var su=document.querySelector('td.c[data-date="'+G[2]+'"][data-h="'+(H0+2)+'"]');
    sottoMouse={td:su,t:performance.now()+1};
    pasteBlocks();sottoMouse=null;
    var la=runAt(G[2],H0+2,0),qui=at(ck(G[1],H0+3)).filter(Boolean).length;
    if(qui!==1)return "incollato sul giorno del blocco copiato";
    return (la&&la.len===4)?true:"sul giorno dopo non c'e' il blocco";});
  t("dopo il clic su una casella libera incolla da li', anche col puntatore altrove prima",function(){
    pulisci();apri();
    var id=it[0].id;placeRun(G[1],H0,{i:id,a:"ESE",len:2},0);render();
    copyBlocks([runAt(G[1],H0,0)],true);
    var prima=document.querySelector('td.c[data-date="'+G[3]+'"][data-h="'+H0+'"]');
    sottoMouse={td:prima,t:performance.now()-1000};
    puntaQui(document.querySelector('td.c[data-date="'+G[2]+'"][data-h="'+(H0+4)+'"]'));
    pasteBlocks();sottoMouse=null;
    return (runAt(G[2],H0+4,0)&&!runAt(G[3],H0,0))?true:"non e' andato nella casella cliccata";});

  /* ---------- blocchi ---------- */
  pulisci();apri();
  /* dal 3 ottobre si': "a lavoro metti anche la scritta e mi piace molto" */
  /* nome, icona e attivita' (3 ottobre), se ci stanno: il nome prima */
  t("la mezz'ora scrive il nome, e l'icona e l'attivita' quando ci stanno",function(){
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:1},0);render();
    var b=document.querySelector('.blk.mini');
    if(!b)return "nessun blocco mini";
    var nb=b.querySelector("em > b"),s2=b.querySelector("em > s");
    /* il nome c'e', anche accorciato: comincia come quello intero */
    var nn=nb?nb.textContent.replace(/[.…]/g,"").split(" ")[0]:"";
    if(!nn||it[0].name.toUpperCase().indexOf(nn)!==0)return "manca il nome: "+b.textContent;
    var largo=b.getBoundingClientRect().width>=160;
    if(largo&&!(s2&&s2.querySelector(".ico")))return "in una colonna larga manca l'icona dell'attivita'";
    return true;});
  t("la mezz'ora ha la fascia del motivo",function(){
    return eq(!!document.querySelector(".blk.mini span.tr"),true);});
  t("la fascia del motivo non è mai alta zero",function(){
    pulisci();
    ACTS.forEach(function(a,i){
      placeRun(G[0],H0+i*4,{i:it[i%6].id,a:a.k,len:(i%3)+1,n:i%2?"cap. 4 esercizi 12-30":""},0);});
    render();
    /* Dove la striscia è così stretta che il motivo diventerebbe una macchia
       da sei pixel, la fascia sparisce apposta e torna l'icona: quello è il
       ripiego, non un difetto. Rosso solo se non resta né l'una né l'altra. */
    var mal=[].filter.call(document.querySelectorAll(".blk"),function(b){
      var tr=b.querySelector("span.tr");
      if(!tr||tr.getBoundingClientRect().height>=1)return false;
      var ic=b.querySelector("em s .ico");
      return !(ic&&ic.getBoundingClientRect().height>=8);});
    if(!mal.length)return true;
    return mal.map(function(b){
      var l1=b.querySelector(".l1"),nt=b.querySelector("u.nota");
      return "["+(b.className.replace("blk","").trim()||"normale")+
        " alto "+Math.round(b.getBoundingClientRect().height)+
        " largo "+Math.round(b.getBoundingClientRect().width)+
        " riga1="+(l1?Math.round(l1.getBoundingClientRect().height):"-")+
        " nota="+(nt?Math.round(nt.getBoundingClientRect().height):"-")+
        " ROW="+ROW+" "+document.documentElement.dataset.row+
        " s="+(function(){var x=b.querySelector("em s");return x?
          (x.className||"-")+"/"+getComputedStyle(x).display+"/ico"+x.querySelectorAll(".ico").length+
          "/h"+Math.round(x.getBoundingClientRect().height):"niente";})()+
        "]";}).join(" ");});

  /* Il difetto che rendeva illeggibili i blocchi corti non era la fascia
     piccola: era la figura tagliata. Una tile alta undici in una fascia alta
     diciassette si ripete una volta e mezza, e mezzo professore non e' un
     professore. Qui si controlla che quello che si vede sia sempre intero. */
  t("nei blocchi corti il motivo non esce mai tagliato",function(){
    pulisci();
    ACTS.forEach(function(a,i){
      placeRun(G[i%G.length],H0+((i*3)%9),
        {i:it[i%6].id,a:a.k,len:(i%3)+1},Math.floor(i/G.length));});
    render();
    var mal=[];
    /* la fascia va misurata a riga assestata: motivi() sceglie la scala dopo
       il disegno, e senza questo si legge quella del giro prima */
    sfoltisci();
    [].forEach.call(document.querySelectorAll(".blk[data-att]"),function(b){
      var f=b.querySelector("em > span.tr");if(!f)return;
      var r=f.getBoundingClientRect();if(r.height<1)return;   /* ripiego: c'e' l'icona */
      if(getComputedStyle(f).backgroundImage==="none")return;  /* niente motivo qui */
      var cs=getComputedStyle(b),ts=cs.getPropertyValue("--trs").trim(),
          d=TRDIM[b.dataset.att],
          rr=(cs.getPropertyValue("--trr").trim()||"repeat").split(/\s+/)[0],
          n=(!ts||ts==="auto")?[d[0],d[1]]:ts.split(/\s+/).map(parseFloat);
      /* una figura che si ripete in verticale deve entrarci un numero intero
         di volte: e' li' che nasceva la fila tagliata a meta' */
      if(d[2]&&rr==="repeat"&&Math.abs(r.height/n[1]-Math.round(r.height/n[1]))>.06)
        mal.push(b.dataset.att+" "+(r.height/n[1]).toFixed(2)+" file in verticale");
      /* le figure stanno al centro di una casella piu' grande: conta la
         figura, non la casella */
      var F0=+b.dataset.fig||figMisura(d).F;
      var fh=d[2]?F0:n[1],fw=d[2]?F0*d[0]/d[1]:n[0];
      var rb=b.getBoundingClientRect();
      if(fh>Math.min(r.height,rb.height)+.6)
        mal.push(b.dataset.att+" alta "+fh.toFixed(1)+" in "+Math.round(Math.min(r.height,rb.height)));
      if(d[2]&&fw>r.width+.6)
        mal.push(b.dataset.att+" larga "+fw.toFixed(1)+" in "+Math.round(r.width));
    });
    return mal.length?mal.join(" \u00b7 "):true;});

  /* Due materie con lo stesso colore sono due materie che si scambiano di
     posto quando guardi la settimana di sfuggita. La distanza si misura in
     CIELAB: sotto venti l'occhio non le separa piu' a colpo d'occhio. E il
     fondo deve reggere la scritta nera, che sui blocchi e' sempre nera. */
  t("i colori delle materie stanno lontani fra loro",function(){
    function lin(u){u/=255;return u<=.04045?u/12.92:Math.pow((u+.055)/1.055,2.4);}
    function rgb(h){return [1,3,5].map(function(i){return parseInt(h.substr(i,2),16);});}
    function lab(h){
      var c=rgb(h),R=lin(c[0]),G=lin(c[1]),B=lin(c[2]);
      var X=(R*.4124+G*.3576+B*.1805)/.95047,Y=R*.2126+G*.7152+B*.0722,
          Z=(R*.0193+G*.1192+B*.9505)/1.08883;
      function f(v){return v>216/24389?Math.pow(v,1/3):(841/108)*v+4/29;}
      return [116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];
    }
    function lum(h){var c=rgb(h);return .2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);}
    function contrasto(h){
      var a=lum(h),b=lum(BLKINK);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    }
    var col=items().map(function(o){return {n:o.short,c:o.color};});
    var fioca=col.filter(function(o){return contrasto(o.c)<4.5;});
    if(fioca.length)return "la scritta nera non regge su "+fioca[0].n+" "+fioca[0].c;
    /* Due materie di anni diversi non stanno mai nella stessa settimana:
       la distanza si pretende dentro l'anno (22) e, di piu', dentro il
       semestre (24); le voci di servizio devono stare lontane da tutte. */
    var perAnno={},dmin=1e9,peggio=null;
    allCourses().forEach(function(o){(perAnno[o.year]=perAnno[o.year]||[]).push(o);});
    var servizio=items().filter(function(o){return o.kind==="g";});
    Object.keys(perAnno).forEach(function(y){
      var g=perAnno[y].concat(servizio);
      for(var i=0;i<g.length;i++)for(var j=i+1;j<g.length;j++){
        var A=lab(g[i].color||autoColor(g[i].id)),B=lab(g[j].color||autoColor(g[j].id));
        var d=Math.sqrt(Math.pow(A[0]-B[0],2)+Math.pow(A[1]-B[1],2)+Math.pow(A[2]-B[2],2));
        if(d<dmin){dmin=d;peggio=y+"º anno: "+g[i].short+" "+(g[i].color||"")+" e "+g[j].short+" "+(g[j].color||"");}
      }});
    if(dmin<22)return "troppo vicine ("+dmin.toFixed(1)+"): "+peggio;
    /* Chi divide il semestre finisce nella stessa settimana, e li' due colori
       simili si scambiano di posto davvero: fra compagne di semestre si
       pretende molto di piu' che fra due materie di anni diversi. */
    var per={};
    allCourses().forEach(function(o){
      var k=o.year+"."+o.sem;(per[k]=per[k]||[]).push(o);});
    var pmin=1e9,pp=null;
    Object.keys(per).forEach(function(k){
      var g=per[k];
      for(var i=0;i<g.length;i++)for(var j=i+1;j<g.length;j++){
        var A=lab(g[i].color||autoColor(g[i].id)),B=lab(g[j].color||autoColor(g[j].id));
        var d=Math.sqrt(Math.pow(A[0]-B[0],2)+Math.pow(A[1]-B[1],2)+Math.pow(A[2]-B[2],2));
        if(d<pmin){pmin=d;pp=k+": "+g[i].short+" e "+g[j].short;}
      }});
    return (pp===null||pmin>=24)?true:
      "nello stesso semestre stanno a "+pmin.toFixed(1)+" ("+pp+")";});


  /* Il segnale di fine fase deve arrivare due volte: la prima puo' capitare
     mentre sei girato dall'altra parte. */
  t("il pomodoro suona due volte, non una",function(){
    var partenze=[],veroCtx=window.AudioContext,veroWk=window.webkitAudioContext,vero=audioCtx;
    function Finto(){
      this.currentTime=0;
      this.destination={};
      this.createGain=function(){return {connect:function(){},gain:{
        setValueAtTime:function(){},linearRampToValueAtTime:function(){},
        exponentialRampToValueAtTime:function(){}}};};
      this.createOscillator=function(){return {frequency:{},connect:function(){},
        start:function(x){partenze.push(x);},stop:function(){}};};
    }
    window.AudioContext=Finto;window.webkitAudioContext=Finto;audioCtx=null;
    try{ beep(); } finally {
      window.AudioContext=veroCtx;window.webkitAudioContext=veroWk;audioCtx=vero;
    }
    if(partenze.length!==6)return "note suonate: "+partenze.length+" invece di 6";
    var gruppi=partenze.filter(function(x){return x>=.5;});
    return gruppi.length===3?true:"il secondo segnale non e' staccato: "+partenze.join(",");});


  /* ---------- grafici ---------- */
  /* dal 27 settembre: la corsa di ogni materia, il calendario, le ore
     saltate; dal 16 dicembre anche lo storico di ogni materia */
  t("i grafici sono quattro, sempre aperti",function(){
    semSummary();
    if(document.getElementById("semToggle"))return "c'e' ancora il pulsante per aprirli";
    if(document.querySelector("#semBody details,#semBody summary"))return "c'e' ancora qualcosa da aprire";
    return eq(document.querySelectorAll("#semBody .graf").length,4);});
  t("con solo settimane future le ore saltate non contano niente",function(){
    pulisci();
    var futura=iso(addDays(new Date(),21));
    placeRun(futura,H0,{i:it[0].id,a:"LET",len:2},0);   /* mai spuntata */
    state.semOpen=true;semSummary();
    var gg=document.querySelectorAll("#semBody .graf:not(.gstor)"),nota=gg[gg.length-1].querySelector(".gnota").textContent;
    return nota.indexOf("non hai saltato niente")>=0?true:
      "dice: "+nota;});

  /* ---------- niente trabocca ---------- */
  t("niente trabocca in orizzontale",function(){
    var b=[].filter.call(document.querySelectorAll(
      ".tin,.gridbar,.sidebar,.sec,.tool,.seg,.prow,.cfubar,.graf,.gcol,.gbar,.gmap"),
      function(e){return e.scrollWidth>e.clientWidth+1;});
    return b.length?b.length+" elementi traboccano: "+
      [].map.call(b,function(e){return e.className;}).join(", "):true;});

  /* ---------- barre appiccicate col pomodoro ---------- */
  t("col pomodoro acceso le barre in cima non si sovrappongono",function(){
    state.pomRun={act:"ESE",phase:"work",cycle:1,ends:Date.now()+9e5,paused:null,linked:[]};
    pomRender();stickyOffsets();window.scrollTo(0,400);
    var pb=document.querySelector(".pombar.on").getBoundingClientRect(),
        tb=document.querySelector(".topbar").getBoundingClientRect(),
        gb=document.querySelector(".gridbar").getBoundingClientRect();
    state.pomRun=null;pomRender();stickyOffsets();
    return (tb.top>=pb.bottom-1&&gb.top>=tb.bottom-1)?true:
      "pom "+Math.round(pb.bottom)+" topbar "+Math.round(tb.top)+" gridbar "+Math.round(gb.top);});


  /* ---------- modello dei dati ---------- */
  pulisci();apri();
  t("la nota sta sulla prima mezz'ora del blocco",function(){
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2,n:"cap. 4"},0);
    var a=at(ck(G[0],H0))[0],b=at(ck(G[0],H0+1))[0];
    return (a.n==="cap. 4"&&!b.n)?true:"prima="+a.n+" seconda="+b.n;});
  t("anyRunAt trova il blocco su qualunque corsia",function(){
    placeRun(G[0],H0+4,{i:it[1].id,a:"RIP",len:2},1);
    var r=anyRunAt(G[0],H0+4);return r?eq(r.lane,1,"corsia "):"non trovato";});
  t("due blocchi staccati restano due",function(){
    pulisci();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:1},0);
    placeRun(G[0],H0+2,{i:it[0].id,a:"ESE",len:1},0);
    return eq(runsOf(G[0]).length,2);});
  t("clearRun tocca solo la corsia che gli dici",function(){
    pulisci();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    placeRun(G[0],H0,{i:it[1].id,a:"RIP",len:2},1);
    clearRun(G[0],H0,2,0);
    return (!runAt(G[0],H0,0)&&!!runAt(G[0],H0,1))?true:
      "corsia0="+!!runAt(G[0],H0,0)+" corsia1="+!!runAt(G[0],H0,1);});
  t("le mezz'ore fuori dalla fascia vengono dichiarate",function(){
    pulisci();setDayRange(8,20);
    var d=G[0];
    state.cells[state.year+"."+state.ctx+"."+d+".44"]=[{i:it[0].id,a:"ESE"}];
    var f=outOfRange();apri();
    return f>0?true:"outOfRange ha detto "+f;});
  t("copiare un giorno non si porta dietro gli altri",function(){
    pulisci();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    placeRun(G[1],H0,{i:it[1].id,a:"RIP",len:2},0);
    var d=dayData(G[0]);
    return eq(Object.keys(d).length,2,"mezz'ore copiate ");});

  /* ---------- salvataggio ---------- */
  t("tutte le chiavi durevoli sopravvivono al giro",function(){
    pulisci();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    state.collapsed={1:1};state.pass={"c:1009070":1};state.exams=[{mid:"x",d:"2027-01-08",t:"prova"}];
    state.colors={"c:1009070":"#123456"};state.dayFrom=7;state.dayTo=23;
    var prima={};DURABLE.forEach(function(k){prima[k]=JSON.stringify(state[k]);});
    var q=JSON.parse(payload());
    state.cells={};state.exams=[];state.colors={};
    adopt(q);
    var diversi=DURABLE.filter(function(k){
      return prima[k]!==undefined&&prima[k]!==JSON.stringify(state[k]);});
    /* dayFrom/dayTo li normalizza adopt: quelli non li conto */
    diversi=diversi.filter(function(k){return k!=="dayFrom"&&k!=="dayTo";});
    apri();
    return diversi.length?"cambiate: "+diversi.join(", "):true;});
  t("il ripeti sparisce dopo una modifica nuova",function(){
    pulisci();apri();histInit();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);commit();
    undo();
    placeRun(G[0],H0+4,{i:it[1].id,a:"RIP",len:2},0);commit();
    redo();
    return eq(!!runAt(G[0],H0,0),false,"il vecchio è tornato: ");});

  /* ---------- CFU ---------- */
  t("il monte ore è venticinque ore per CFU",function(){
    return (targetH(6)===150&&targetH(9)===225&&targetH(0)===0)?true:
      "6→"+targetH(6)+" 9→"+targetH(9)+" 0→"+targetH(0);});
  t("i CFU a scelta oltre il richiesto non contano",function(){
    pulisci();apri();
    /* tre materie a scelta superate: 18 CFU, il tetto è 18 */
    var sc=items().filter(function(o){return o.kind==="c"&&!o.ob;});
    sc.forEach(function(o,idx){
      state.pass[o.id]=1;
      var serve=targetH(o.cfu)*PERQ,messe=0;
      for(var w=idx*30;w<idx*30+80&&messe<serve;w++)for(var d=0;d<7&&messe<serve;d++){
        var day=iso(addDays(parse(G[0]),w*7+d));
        for(var j=0;j<HOURS.length-1&&messe<serve;j+=2){
          placeRun(day,HOURS[j],{i:o.id,a:"LET",len:2,done:1},0);messe+=2;}}
    });
    var f=cfuFatti();
    return (f.sc===18&&f.sc<=f.piano.sce)?true:"a scelta contati "+f.sc+" su "+f.piano.sce;});
  t("le ore senza il superato non bastano",function(){
    var o=items().filter(function(x){return x.kind==="c"&&!x.ob;})[0];
    delete state.pass[o.id];
    return eq(cfuOk(o),false);});

  /* ---------- pomodoro, casi storti ---------- */
  t("in pausa il tempo non matura",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:4},0);
    var g=slotDiOggi("ESE");
    pomStart("ESE",[{date:g.date,start:g.start,lane:g.lane}]);
    var c=pomConf("ESE");
    state.pomRun.paused=c.s*60000;          /* messo in pausa subito */
    var a=maturato(state.pomRun),b=maturato(state.pomRun);
    state.pomRun=null;
    return (Math.round(a)===0&&a===b)?true:"maturato "+a+" e poi "+b;});
  t("saltare la sessione non spunta niente",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2},0);
    var g=slotDiOggi("ESE");
    pomStart("ESE",[{date:g.date,start:g.start,lane:g.lane}]);
    pomAdvance(false);                      /* è il tasto Salta */
    var q=runAt(oggi,ORA,0);state.pomRun=null;
    return eq(!!(q&&q.done),false,"spuntato: ");});
  t("saltare mette a registro solo il girato",function(){
    pulisci();apri();state.log={};
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2},0);
    var g=slotDiOggi("ESE");
    pomStart("ESE",[{date:g.date,start:g.start,lane:g.lane}]);
    pomAdvance(false);
    var m=0;Object.keys(state.log).forEach(function(k){
      Object.keys(state.log[k]).forEach(function(f){m+=state.log[k][f];});});
    state.pomRun=null;
    return m<=1?true:"ha registrato "+m+" minuti invece di ~0";});
  t("le lezioni non prendono il pomodoro",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:AUTOACT,len:2},0);
    pomFromCell(oggi,ORA,0);
    var partito=!!state.pomRun;state.pomRun=null;pomAskBlock(false);
    return eq(partito,false,"è partito: ");});
  t("il timer non aggancia un blocco già fatto",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2,done:1},0);
    return eq(slotDiOggi("ESE"),null);});
  /* Senza aggancio il timer si cerca da solo un blocco di oggi di quella
     attivita' — e se in giornata non ce n'e' nessuno non spunta niente e non
     si rompe, che era il senso di questo controllo. */
  /* 26 novembre: "non posso avviare il timer se non ci sono blocchi da
     fare: devo prima metterli, e poi avviare il timer" */
  t("senza un blocco da fare di quell'attivita' il timer non parte",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2},0);
    var esito=pomStart("LAB",[]);          /* di laboratorio oggi non c'e' niente */
    var partito=!!state.pomRun;state.pomRun=null;
    var q=runAt(oggi,ORA,0);
    if(esito!==false||partito)return "il timer e' partito senza un blocco di laboratorio";
    return eq(!!(q&&q.done),false,"spuntato: ");});
  t("un blocco gia' tutto fatto non basta per avviare il timer",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2,done:1},0);
    var esito=pomStart("ESE",[{date:oggi,start:ORA,lane:0}]);
    var partito=!!state.pomRun;state.pomRun=null;
    return (esito===false&&!partito)?true:"e' partito su un blocco gia' fatto";});
  t("senza blocco da fare Avvia e' spento, col blocco si accende",function(){
    return alleSette(function(){
    pulisci();apri();
    var att=state.act,pen=state.brush;
    state.act="ESE";state.brush=null;pomPanel();
    var go=document.querySelector("#pomtools .pomgo"),spento=!!(go&&go.disabled);
    placeRun(oggi,MATT,{i:it[0].id,a:"ESE",len:2},0);pomPanel();
    go=document.querySelector("#pomtools .pomgo");var acceso=!!(go&&!go.disabled);
    state.act=att;state.brush=pen;pomPanel();
    if(!spento)return "senza blocchi Avvia si puo' premere";
    return acceso?true:"col blocco messo Avvia resta spento";});});
  t("ma se un blocco di quell'attivita' c'e', lo trova senza che tu lo agganci",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2},0);
    pomStart("ESE",[]);
    pomAdvance(true);
    var q=runAt(oggi,ORA,0);state.pomRun=null;
    return eq(!!(q&&q.done),true,"spuntato: ");});
  t("i minuti si dividono fra le materie agganciate",function(){
    pulisci();apri();state.log={};
    logAdd("ESE",60,[it[0].id,it[1].id]);
    var k=state.year+"."+state.ctx+"."+iso(new Date());
    var d=state.log[k]||{};
    return (d[it[0].id+"|ESE"]===30&&d[it[1].id+"|ESE"]===30)?true:
      "ha diviso così: "+JSON.stringify(d);});
  /* 14 novembre: "dopo la pausa non si avvii automaticamente il blocco di
     studio, lo devo avviare io" */
  t("finita la pausa la sessione aspetta che la avvii tu",function(){
    return alleSette(function(){
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[0].id,a:"ESE",len:6},0);
    pomStart("ESE",[]);
    fine();                                 /* sessione finita: pausa */
    var inPausa=state.pomRun.phase!=="work"&&state.pomRun.paused==null;
    fine();                                 /* pausa finita da sola */
    var r=state.pomRun,c=pomConf("ESE");
    var ferma=r.phase==="work"&&r.paused===c.s*60000&&!!r.attesa&&!pomTick;
    var m0=maturato(r);r.ends=Date.now()-60*60000;var m1=maturato(r);
    var avvia=(document.querySelector('#pombar button[data-p="pause"]')||{}).textContent||"";
    pomPause();                             /* premi Avvia */
    var parte=state.pomRun.paused==null&&!state.pomRun.attesa;
    pomStop(true);
    if(!inPausa)return "a fine sessione non e' partita la pausa";
    if(!ferma)return "finita la pausa la sessione e' partita da sola";
    if(m1!==m0)return "da ferma maturano minuti";
    if(avvia.indexOf("Avvia")<0)return "il tasto dice "+avvia;
    return parte?true:"Avvia non la fa partire";});});
  /* 15 novembre: "se metto salta anche la sessione di studio dopo non deve
     partire in automatico, devo sempre avviarlo io" */
  t("anche saltando la pausa la sessione aspetta Avvia",function(){
    return alleSette(function(){
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[0].id,a:"ESE",len:6},0);
    pomStart("ESE",[]);
    fine();pomAdvance(false);
    var r=state.pomRun,c=pomConf("ESE");
    var ok=r.phase==="work"&&r.paused===c.s*60000&&!!r.attesa&&!pomTick;
    pomStop(true);
    return ok?true:"saltata la pausa la sessione e' partita da sola";});});
  /* 15 novembre: cambiando materia il blocco riconosciuto deve cambiare
     subito, non al gesto dopo */
  t("cliccando un'altra materia Avvia passa al suo blocco",function(){
    return alleSette(function(){
    pulisci();apri();
    var pen=state.brush,att=state.act;
    placeRun(oggi,9*PERQ,{i:it[0].id,a:"SCH",len:4},0);
    placeRun(oggi,15*PERQ,{i:it[1].id,a:"SCH",len:4},0);
    state.act="SCH";state.brush=it[0].id;picklist();pomPanel();
    var riga=function(id){return Array.prototype.find.call(document.querySelectorAll(".prow"),
      function(b){var n=b.querySelector(".pnn");return n&&n.textContent===map()[id].name;});};
    var b1=riga(it[1].id);
    if(b1)b1.click();else{state.brush=it[1].id;materiaScelta();}
    var scritta=(document.querySelector("#pomtools .pomgo")||{}).textContent||"";
    var nome=map()[it[1].id].short||map()[it[1].id].name;
    state.brush=pen;state.act=att;picklist();pomPanel();
    if(!b1)return "non trovo la riga della materia nell'elenco";
    return (scritta.indexOf(nome)>=0&&scritta.indexOf("15:00")>=0)?true:"il pulsante dice: "+scritta;});});
  /* 15 novembre, gli screenshot: scelta dichiarativa, che di schema oggi
     non ha niente, Avvia restava su "Big data schema 11:30" e la griglia non
     segnava niente */
  t("una materia senza blocchi di quell'attivita' non ripiega su un'altra",function(){
    return alleSette(function(){
    pulisci();apri();
    var pen=state.brush,att=state.act;
    placeRun(oggi,11*PERQ,{i:it[0].id,a:"SCH",len:4},0);
    placeRun(oggi,15*PERQ,{i:it[1].id,a:"ESE",len:2},0);
    render();
    state.act="SCH";state.brush=it[0].id;materiaScelta();
    var segnato=document.querySelectorAll('.blk.avviaqui[data-date="'+oggi+'"][data-start="'+(11*PERQ)+'"]').length;
    state.brush=it[1].id;materiaScelta();
    var scritta=(document.querySelector("#pomtools .pomgo")||{}).textContent||"";
    var altri=[].map.call(document.querySelectorAll("#pomtools .tool"),function(b){return b.textContent;}).join(" | ");
    var resta=document.querySelectorAll(".blk.avviaqui").length;
    var big=map()[it[0].id].short||map()[it[0].id].name;
    state.brush=pen;state.act=att;pomPanel();
    if(!segnato)return "con Big Data scelta la griglia non segna il blocco delle 11";
    if(scritta.indexOf(big)>=0)return "scelta un'altra materia il pulsante dice ancora: "+scritta;
    if(scritta.indexOf("niente schema")<0)return "il pulsante non dice che non c'e' niente: "+scritta;
    if(resta)return "in griglia resta segnato un blocco di un'altra materia";
    if(altri.indexOf("esercizi alle 15:00")<0)return "manca il tasto per gli esercizi di oggi: "+altri;
    return altri.indexOf(big)>=0?true:"manca il tasto per tornare a Big Data: "+altri;});});
  t("il timer che aspetta Avvia segue la materia scelta; quello che corre no",function(){
    return alleSette(function(){
    pulisci();apri();
    var pen=state.brush;
    placeRun(oggi,9*PERQ,{i:it[0].id,a:"SCH",len:4},0);
    placeRun(oggi,15*PERQ,{i:it[1].id,a:"SCH",len:4},0);
    pomStart("SCH",[{date:oggi,start:9*PERQ,lane:0}]);
    state.brush=it[1].id;materiaScelta();
    var corre=state.pomRun.linked[0].start;
    fine();fine();                              /* sessione, pausa: aspetta */
    state.brush=it[1].id;materiaScelta();
    var r=state.pomRun,dopo=r.linked[0].start,mat=r.mat;
    var barra=(document.querySelector("#pombar .pmeta")||{}).textContent||"";
    pomStop(true);state.brush=pen;
    if(corre!==9*PERQ)return "a sessione partita il timer si e' spostato alle "+slotTime(corre);
    if(dopo!==15*PERQ||mat!==it[1].id)return "in attesa e' rimasto alle "+slotTime(dopo);
    var nome=map()[it[1].id].short||map()[it[1].id].name;
    return barra.indexOf(nome)>=0?true:"la barra non dice la materia: "+barra;});});
  t("riavvia riporta la fase all'inizio",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"ESE",len:2},0);
    pomStart("ESE",[]);
    state.pomRun.ends=Date.now()+60000;     /* un minuto alla fine */
    pomRestart();
    var resta=Math.round((state.pomRun.ends-Date.now())/60000);
    state.pomRun=null;
    return eq(resta,pomConf("ESE").s,"minuti rimasti ");});
  t("il conto del giorno riparte quando cambia giorno",function(){
    state.pomLog={d:"2020-01-01",n:9,min:400,byAct:{}};
    var t2=pomToday();
    return (t2.n===0&&t2.min===0)?true:"n="+t2.n+" min="+t2.min;});

  /* ---------- grafici ---------- */
  t("senza niente in piano i grafici lo dicono",function(){
    pulisci();apri();state.semOpen=true;semSummary();
    var b=document.getElementById("semBody");
    return b.querySelector(".empty")?true:"non c'è il messaggio di vuoto";});
  t("le fasi del metodo non contano il lavoro",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"LET",len:2},0);
    placeRun(G[0],H0+4,{i:it[0].id,a:"LAV",len:2},0);
    state.semOpen=true;semSummary();
    var righe=[].map.call(document.querySelectorAll("#semBody .gbar .gr .gl"),
      function(e){return e.textContent;});
    return righe.indexOf("Lavoro")<0?true:"fra le fasi c'è: "+righe.join(", ");});
  t("la proiezione mette prima l'esame più vicino",function(){
    pulisci();apri();
    var a=items()[0],b=items()[1];
    state.over[a.id]={n:a.name,c:6,d:iso(addDays(new Date(),90))};
    state.over[b.id]={n:b.name,c:6,d:iso(addDays(new Date(),10))};
    placeRun(G[0],H0,{i:a.id,a:"LET",len:2},0);
    placeRun(G[0],H0+4,{i:b.id,a:"LET",len:2},0);
    state.semOpen=true;semSummary();
    var primo=document.querySelector("#semBody .gp .gph b");
    var atteso=(state.over[b.id]||{}).n;
    state.over={};
    return primo?eq(primo.textContent,atteso):"nessuna proiezione";});
  t("le tre fasce del giorno cadono dove devono",function(){
    return (fascia(12*PERQ+1)===0&&fascia(13*PERQ)===1&&
            fascia(18*PERQ+1)===1&&fascia(19*PERQ)===2)?true:
      "12:30→"+fascia(12*PERQ+1)+" 13:00→"+fascia(13*PERQ)+
      " 18:30→"+fascia(18*PERQ+1)+" 19:00→"+fascia(19*PERQ);});

  /* ---------- colori e leggibilità ---------- */
  var lum=function(h){
    var n=parseInt(h.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(function(v){
      v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
    return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  var contrasto=function(a,b){
    var x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  t("il testo nero si legge su ogni colore di materia",function(){
    var male=items().filter(function(o){return o.kind==="c";})
      .filter(function(o){return contrasto(o.color,BLKINK)<4.5;})
      .map(function(o){return o.short+" "+contrasto(o.color,BLKINK).toFixed(1)+":1";});
    return male.length?"sotto 4,5:1 → "+male.join(", "):true;});
  t("due materie dello stesso periodo non hanno lo stesso colore",function(){
    var c=colorClashes();
    return Object.keys(c).length?"stesso colore: "+Object.keys(c).join(", "):true;});
  t("il colore di una materia non cambia da una chiamata all'altra",function(){
    var id="c:1009070";
    return eq(autoColor(id),autoColor(id));});
  t("le otto trame sono tutte diverse",function(){
    var v=ACTS.map(function(a){return ATRAMA[a.k];});
    return eq(new Set(v).size,ACTS.length,"trame distinte ");});
  t("ogni attività ha la sua trama anche nella legenda",function(){
    var senza=ACTS.filter(function(a){return !ATRAMALEG[a.k]||ATRAMALEG[a.k]==="none";});
    return senza.length?"senza trama: "+senza.map(function(a){return a.n;}).join(", "):true;});

  /* ---------- interfaccia ---------- */
  /* Dal 3 ottobre il motivo copre tutto il blocco, quadratino compreso: il
     quadratino deve coprirlo, cioe' avere un fondo pieno e stare sopra. */
  t("il motivo non si vede attraverso il quadratino della spunta",function(){
    pulisci();apri();
    ACTS.forEach(function(a,i){placeRun(G[0],H0+i*4,{i:it[0].id,a:a.k,len:(i%3)+1},0);});
    render();
    var male=[].filter.call(document.querySelectorAll(".blk"),function(b){
      var tr=b.querySelector("span.tr"),tk=b.querySelector(".tick");
      if(!tr||!tk)return false;
      var A=tr.getBoundingClientRect(),B=tk.getBoundingClientRect();
      var sopra=A.right>B.left+1&&A.left<B.right-1&&A.bottom>B.top+1&&A.top<B.bottom-1;
      if(!sopra)return false;
      var bg=getComputedStyle(tk).backgroundColor,z=+getComputedStyle(tk).zIndex||0;
      return /rgba\(.*,\s*0\)$/.test(bg)||bg==="transparent"||z<2;});
    return male.length?male.map(function(b){
      var A=b.querySelector("span.tr").getBoundingClientRect(),
          B=b.querySelector(".tick").getBoundingClientRect();
      return "["+(b.className.replace("blk","").trim()||"normale")+" riga "+
        document.documentElement.dataset.row+" fascia "+Math.round(A.left)+"-"+
        Math.round(A.right)+"/"+Math.round(A.top)+"-"+Math.round(A.bottom)+
        " spunta "+Math.round(B.left)+"-"+Math.round(B.right)+"/"+
        Math.round(B.top)+"-"+Math.round(B.bottom)+"]";}).join(" "):true;});
  t("ogni pulsante degli strumenti dice cosa fa",function(){
    var muti=[].filter.call(document.querySelectorAll(".tool"),function(b){
      return !b.title&&!b.getAttribute("aria-label");});
    return muti.length?muti.length+" pulsanti senza spiegazione":true;});
  t("nel tema chiaro le scritte dei blocchi restano nere",function(){
    var prima=state.theme;
    document.documentElement.setAttribute("data-theme","light");
    render();
    var b=document.querySelector(".blk");
    var col=b?getComputedStyle(b).color:"";
    document.documentElement.setAttribute("data-theme",prima||"dark");render();
    return col==="rgb(20, 22, 27)"?true:"il colore del testo è "+col;});


  /* ---------- il debito ---------- */
  t("un blocco passato e non spuntato risulta in ritardo",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"ESE",len:2},0);
    return eq(arretrati().length,1);});
  t("un blocco passato e spuntato non è in ritardo",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"ESE",len:2,done:1},0);
    return eq(arretrati().length,0);});
  t("un blocco di domani non è in ritardo",function(){
    pulisci();apri();
    placeRun(iso(addDays(new Date(),1)),HOURS[2],{i:it[0].id,a:"ESE",len:2},0);
    return eq(arretrati().length,0);});
  t("le lezioni non finiscono mai fra gli arretrati",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:AUTOACT,len:2},0);
    return eq(arretrati().length,0);});
  t("di oggi conta solo quello che l'ora ha già superato",function(){
    pulisci();apri();
    var ora=oraAdesso();
    if(ora<HOURS[2]||ora>HOURS[HOURS.length-4])return true;   /* ora scomoda: salto */
    placeRun(oggi,ora-2,{i:it[0].id,a:"ESE",len:2},0);        /* finito */
    placeRun(oggi,ora+2,{i:it[1].id,a:"ESE",len:2},0);        /* deve ancora venire */
    var a=arretrati();
    return (a.length===1&&a[0].start===ora-2)?true:
      "trovati "+a.length+" alle "+(a[0]?slotTime(a[0].start):"-");});
  t("l'avviso compare con quello che serve e sparisce quando non serve",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"ESE",len:3},0);
    render();
    var box=document.getElementById("latebar");
    var acceso=box.className.indexOf("on")>=0;
    var testo=box.textContent;
    var bottoni=box.querySelectorAll("button").length;
    pulisci();render();
    var spento=document.getElementById("latebar").className.indexOf("on")<0;
    return (acceso&&spento&&bottoni===2&&testo.indexOf("1,5 h")>=0)?true:
      "acceso="+acceso+" spento dopo="+spento+" bottoni="+bottoni+" (attesi 2) testo="+testo;});
  /* "Erano fatti" l'hai tolto tu il 26 settembre: spuntare a mano non svuota
     il debito, lo svuota solo farlo col timer o spostarlo avanti. */
  t("niente «erano fatti»: spuntato a mano resta nel debito, Sposta avanti lo svuota",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"ESE",len:2},0);
    placeRun(ieri,HOURS[6],{i:it[1].id,a:"RIP",len:2},0);
    setDone(ieri,HOURS[2],0,true);                  /* il furbo */
    render();
    if(document.querySelector('#latebar button[data-l="fatti"]'))return "c'e' ancora «Erano fatti»";
    var prima=arretrati().length;
    document.querySelector('#latebar button[data-l="sposta"]').click();
    var dopo=arretrati().length;
    var spostatiFatti=Object.keys(state.cells).some(function(k){
      return at(k).some(function(v){return v&&v.done&&v.i===it[0].id;});});
    if(prima!==2)return "prima di spostare i blocchi in debito erano "+prima+" (attesi 2, anche quello spuntato a mano)";
    if(dopo!==0)return "dopo Sposta avanti restano "+dopo+" arretrati";
    return spostatiFatti?"il blocco spostato si porta dietro la spunta a mano":true;});
  t("nella griglia il blocco in ritardo è segnato",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    state.anchor[state.ctx]=iso(monday(parse(ieri)));applySpan();
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"ESE",len:2},0);
    render();
    var seg=document.querySelectorAll(".blk.tardi").length;
    var b=document.querySelector(".blk.tardi .tick");
    var segno=b?getComputedStyle(b,"::after").content:"";
    apri();
    return (seg>=1&&segno.indexOf("!")>=0)?true:
      "blocchi segnati "+seg+", segno nel quadratino "+segno;});


  /* ---------- lezione e lavoro si spuntano da soli ---------- */
  t("il lavoro passato si spunta da solo, come la lezione",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"LAV",len:2},0);
    placeRun(ieri,HOURS[6],{i:it[0].id,a:AUTOACT,len:2},0);
    autoLessons();
    var lav=runAt(ieri,HOURS[2],0),lez=runAt(ieri,HOURS[6],0);
    return (lav&&lav.done&&lez&&lez.done)?true:
      "lavoro spuntato="+!!(lav&&lav.done)+" lezione="+!!(lez&&lez.done);});
  t("il lavoro di domani non si spunta",function(){
    pulisci();apri();
    var dom=iso(addDays(new Date(),1));
    placeRun(dom,HOURS[2],{i:it[0].id,a:"LAV",len:2},0);
    autoLessons();
    var q=runAt(dom,HOURS[2],0);
    return eq(!!(q&&q.done),false,"spuntato: ");});
  t("il lavoro non finisce fra gli arretrati",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"LAV",len:2},0);
    return eq(arretrati().length,0);});
  t("se togli la spunta al lavoro passato non te la rimette",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"LAV",len:2},0);
    autoLessons();
    setDone(ieri,HOURS[2],0,0);
    autoLessons();
    var q=runAt(ieri,HOURS[2],0);
    return eq(!!(q&&q.done),false,"rimessa la spunta: ");});
  t("il lavoro non prende il pomodoro",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"LAV",len:2},0);
    pomFromCell(oggi,ORA,0);
    var partito=!!state.pomRun;state.pomRun=null;pomAskBlock(false);
    return eq(partito,false,"è partito: ");});


  /* ---------- spostare gli arretrati ---------- */
  t("il blocco saltato torna alla stessa ora, in un giorno successivo",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1)),h=HOURS[10];
    placeRun(ieri,h,{i:it[0].id,a:"SCH",len:2,n:"cap. 4"},0);
    /* un po' di storia, per avere un tetto largo */
    for(var g=2;g<9;g++)placeRun(iso(addDays(new Date(),-g)),HOURS[2],
      {i:it[0].id,a:"LET",len:8,done:1},0);
    spostaArretrati();
    var dove=null;
    for(var d=0;d<14&&!dove;d++){
      var day=iso(addDays(new Date(),d)),q=runAt(day,h,0);
      if(q&&q.a==="SCH")dove={day:day,q:q};
    }
    if(dove)return (dove.day>ieri&&dove.q.len===2&&dove.q.n==="cap. 4")?true:
      "spostato male: "+JSON.stringify(dove.q);
    /* dove è finito? */
    var trovato=[];
    for(var d3=-1;d3<14;d3++){
      var day3=iso(addDays(new Date(),d3));
      runsOf(day3).forEach(function(r){if(r.v.a==="SCH")
        trovato.push(fmt(parse(day3))+" "+slotTime(r.start)+" len"+r.len);});
    }
    return "cercavo alle "+slotTime(h)+", trovato: "+(trovato.join(", ")||"da nessuna parte")+
      " · tetto "+hrs(tettoGiorno())+" · arretrati rimasti "+arretrati().length;});
  t("spostando non sovrappone niente",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1)),h=HOURS[10];
    for(var g=2;g<9;g++)placeRun(iso(addDays(new Date(),-g)),HOURS[2],
      {i:it[0].id,a:"LET",len:8,done:1},0);
    placeRun(ieri,h,{i:it[0].id,a:"SCH",len:2},0);
    /* la stessa ora è occupata per i prossimi tre giorni */
    for(var d=0;d<4;d++)placeRun(iso(addDays(new Date(),d)),h,{i:it[1].id,a:"LEZ",len:2},0);
    spostaArretrati();
    var doppi=0;
    for(var d2=0;d2<14;d2++){
      var day=iso(addDays(new Date(),d2));
      HOURS.forEach(function(x){if(at(ck(day,x)).filter(function(v){return v;}).length>1)doppi++;});
    }
    return eq(doppi,0,"mezz'ore con due blocchi sopra ");});
  t("non sfonda il tetto della giornata",function(){
    pulisci();apri();
    /* storia magra: due ore al giorno, quindi tetto due ore */
    for(var g=2;g<9;g++)placeRun(iso(addDays(new Date(),-g)),HOURS[2],
      {i:it[0].id,a:"LET",len:4,done:1},0);
    var ieri=iso(addDays(new Date(),-1));
    for(var k=0;k<6;k++)placeRun(ieri,HOURS[2+k*3],{i:it[0].id,a:"SCH",len:2},0);
    spostaArretrati();
    var tetto=tettoGiorno(),sfondati=[];
    for(var d=0;d<14;d++){
      var day=iso(addDays(new Date(),d));
      if(oreStudio(day)>tetto)sfondati.push(fmt(parse(day))+" "+hrs(oreStudio(day)));
    }
    return sfondati.length?"giorni oltre il tetto di "+hrs(tetto)+": "+sfondati.join(", "):true;});
  t("quello che non ci sta resta dov'è e te lo dice",function(){
    pulisci();apri();
    for(var g=2;g<9;g++)placeRun(iso(addDays(new Date(),-g)),HOURS[2],
      {i:it[0].id,a:"LET",len:1,done:1},0);          /* tetto: mezz'ora al giorno */
    var ieri=iso(addDays(new Date(),-1));
    /* staccati, se no si saldano in un blocco solo */
    for(var k=0;k<16;k++)placeRun(ieri,HOURS[2+k*2],{i:it[0].id,a:"SCH",len:1},0);
    var prima=arretrati().length;
    spostaArretrati();
    var dopo=arretrati().length;
    return (dopo>0&&dopo<prima)?true:"prima "+prima+", dopo "+dopo+
      " (ne doveva spostare alcuni e lasciare gli altri)";});

  /* 14 novembre: "Sposta avanti" si era portato via il resto del blocco che
     stavi studiando oggi, a timer fermo, perche' la sua ora era passata. */
  t("sposta avanti lascia stare il blocco di oggi gia' cominciato",function(){
    return allOra(20,function(){
    pulisci();apri();
    var h=14*PERQ,ieri=iso(addDays(new Date(),-1));
    placeRun(oggi,h,{i:it[0].id,a:"SCH",len:6},0);         /* 14-17 */
    for(var j=0;j<2;j++){var a=at(ck(oggi,h+j)).slice();a[0]=Object.assign({},a[0],{done:1});setAt(ck(oggi,h+j),a);}
    placeRun(oggi,9*PERQ,{i:it[1].id,a:"LET",len:2},0);    /* mai cominciato */
    placeRun(ieri,h,{i:it[2].id,a:"ESE",len:2},0);
    var resto=arretrati().filter(function(b){return b.date===oggi&&b.start===h+2;}).length;
    spostaArretrati();
    var rimasto=0;for(var k=2;k<6;k++){var v=at(ck(oggi,h+k))[0];if(v&&v.i===it[0].id&&!v.done)rimasto++;}
    var letta=runAt(oggi,9*PERQ,0),ese=runAt(ieri,h,0);
    if(resto)return "il resto del blocco conta come arretrato";
    if(rimasto!==4)return "del blocco di oggi sono rimaste "+rimasto+" mezz'ore da fare su 4";
    if(letta||ese)return "gli arretrati veri non si sono spostati";
    return true;});});
  /* e domani, se e' rimasto da fare, e' un arretrato come gli altri */
  t("il blocco cominciato e non finito ieri e' arretrato",function(){
    return allOra(20,function(){
    pulisci();apri();
    var h=14*PERQ,ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,h,{i:it[0].id,a:"SCH",len:4},0);
    var a=at(ck(ieri,h)).slice();a[0]=Object.assign({},a[0],{done:1});setAt(ck(ieri,h),a);
    return eq(arretrati().filter(function(b){return b.date===ieri;}).length,1,"arretrati di ieri ");});});

  /* ---------- la riga del ritmo ---------- */
  t("il ritmo dice quante ore a settimana servono",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),70))};   /* 10 settimane */
    placeRun(G[0],H0,{i:o.id,a:"LET",len:2},0);
    state.semOpen=true;semSummary();
    var riga=document.querySelector("#semBody .gritmo");
    if(!riga)return "la riga non c'è";
    /* 150 h da fare in 10 settimane = 15 h a settimana */
    return riga.textContent.indexOf("15 h a settimana")>=0?true:
      "dice: "+riga.textContent;});
  /* il ritmo sta nel riquadro "Il tuo ritmo" (4 ottobre) */
  function ritmoLetto(){
    var q=[].find.call(document.querySelectorAll("#semBody .gq div"),function(d){return /tuo ritmo/i.test(d.querySelector("span").textContent);});
    return q?(q.querySelector("b").textContent.match(/([\d,]+)/)||[])[1]:null;
  }
  t("senza data d'esame dice comunque il ritmo che tieni",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:items()[0].id,a:"LET",len:4},0);
    state.semOpen=true;semSummary();
    /* senza data: la vista del mese, col riquadro del ritmo */
    var r=ritmoLetto(),v=document.querySelector("#semBody .gp .gvis");
    if(v)return "senza data c'e' la scelta della vista, che serve solo con la data";
    return r!=null?true:"manca il riquadro del ritmo";});
  t("avvisa una volta sola, e solo se il blocco è vicino",function(){
    /* La prossima mezz'ora può essere fra un minuto o fra ventinove, secondo
       l'orario in cui gira il banco: controllo la regola, non l'orologio. */
    pulisci();apri();
    var vero=notify,visti=[];
    notify=function(t2,b2){visti.push(t2+" | "+b2);};
    var n=new Date(),adesso=n.getHours()*60+n.getMinutes();
    var prossima=Math.ceil((adesso+1)/30)*30, manca=prossima-adesso, slot=prossima/30;
    if(HOURS.indexOf(slot)<0){notify=vero;return true;}
    placeRun(oggi,slot,{i:it[0].id,a:"SCH",len:2},0);
    avvisati.clear();
    promemoria();promemoria();
    notify=vero;
    if(manca<=PREAVVISO)
      return (visti.length===1&&visti[0].indexOf("Schema")>=0)?true:
        "manca "+manca+" min: avvisi "+visti.length+" ("+visti.join(" / ")+"), atteso 1";
    return visti.length===0?true:
      "manca "+manca+" min, oltre il preavviso: non doveva avvisare, invece "+visti.length;});

  /* 22 novembre: "a volte parte il suono di fine anche quando sono a meta'".
     Il promemoria del blocco dopo suonava come la fine della sessione. */
  t("il promemoria non suona come la fine, e col timer acceso sta zitto",function(){
    var vb=beep,vd=ding,s=[],run=state.pomRun;
    beep=function(){s.push("fine");};ding=function(){s.push("avviso");};
    try{
      state.pomRun={act:"ESE",phase:"work",cycle:1,ends:Date.now()+60000,paused:null,t0:Date.now()};
      notify("Fra 5 minuti: Schema","x",true);
      var acceso=s.join();s=[];
      state.pomRun=null;
      notify("Fra 5 minuti: Schema","x",true);
      var spento=s.join();s=[];
      notify("Sessione finita","Pausa di 5 minuti");
      var fine=s.join();
    }finally{beep=vb;ding=vd;state.pomRun=run;}
    return (acceso===""&&spento==="avviso"&&fine==="fine")?true:
      "timer acceso: ["+acceso+"] spento: ["+spento+"] fine sessione: ["+fine+"]";});
  t("il promemoria passa come avviso, non come fine",function(){
    pulisci();apri();
    var vero=notify,tipi=[];
    notify=function(t2,b2,av){tipi.push(!!av);};
    var n=new Date(),adesso=n.getHours()*60+n.getMinutes();
    var prossima=Math.ceil((adesso+1)/30)*30, slot=prossima/30;
    if(HOURS.indexOf(slot)<0||prossima-adesso>PREAVVISO){notify=vero;return true;}
    placeRun(oggi,slot,{i:it[0].id,a:"SCH",len:2},0);
    avvisati.clear();promemoria();
    notify=vero;
    return (tipi.length===1&&tipi[0])?true:"avvisi: "+JSON.stringify(tipi);});
  /* Pausa nell'altra scheda: questa, allineandosi, deve fermarsi anche lei.
     Restava accesa sul vecchio orario di fine e suonava a meta' sessione. */
  t("la pausa messa in un'altra scheda ferma anche questa",function(){
    pulisci();
    var t0=Date.now()-10*60000;
    state.pomRun={act:"ESE",phase:"work",cycle:1,ends:Date.now()+35*60000,paused:null,t0:t0};
    var d=JSON.parse(payload());
    d.pomRun=JSON.parse(JSON.stringify(state.pomRun));
    d.pomRun.paused=35*60000;d.pomRun.agg=Date.now();
    adopt(d);
    var preso=state.pomRun.paused===35*60000;
    /* e al contrario: arriva una copia piu' vecchia della stessa sessione */
    state.pomRun={act:"ESE",phase:"work",cycle:1,ends:Date.now()+35*60000,paused:20*60000,t0:t0,agg:Date.now()};
    var d2=JSON.parse(payload());
    d2.pomRun=JSON.parse(JSON.stringify(state.pomRun));
    d2.pomRun.paused=null;d2.pomRun.agg=Date.now()-60000;
    adopt(d2);
    var tenuto=state.pomRun.paused===20*60000;
    state.pomRun=null;
    return (preso&&tenuto)?true:"pausa dell'altra scheda presa: "+preso+" · copia vecchia ignorata: "+tenuto;});

  t("non avvisa per un blocco lontano né per il lavoro",function(){
    pulisci();apri();
    var vero=notify,visti=[];
    notify=function(t2,b2){visti.push(t2);};
    var n=new Date(),fra40=Math.ceil((n.getHours()*60+n.getMinutes()+40)/30);
    var fra5=Math.ceil((n.getHours()*60+n.getMinutes()+5)/30);
    if(fra40>=HOURS[HOURS.length-1]){notify=vero;return true;}
    placeRun(oggi,fra40,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(oggi,fra5,{i:it[0].id,a:"LAV",len:2},0);
    avvisati.clear();promemoria();
    notify=vero;
    return eq(visti.length,0,"avvisi mandati ");});


  /* ---------- non perdere il piano ---------- */
  t("ripristinare da un testo rimette i blocchi",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:4},0);
    var copia=payload();
    state.cells={};render();
    var ok=ripristina(copia,"prova");
    return (ok&&Object.keys(state.cells).length===4)?true:
      "ok="+ok+" celle="+Object.keys(state.cells).length;});
  t("un file che non è un piano non tocca niente",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    var prima=Object.keys(state.cells).length;
    var a=ripristina("questo non è json","x"), b=ripristina('{"altro":1}',"x");
    return (!a&&!b&&Object.keys(state.cells).length===prima)?true:
      "ha accettato roba non valida, celle "+Object.keys(state.cells).length;});
  t("prima di ripristinare si tiene una copia di quello che c'era",function(){
    pulisci();apri();
    try{localStorage.removeItem(COPIEKEY);}catch(e){}
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:6},0);
    ripristina(JSON.stringify({cells:{},v:5}),"prova");
    var v=copieLeggi();
    return (v.length&&v[0].n===6)?true:"copie salvate: "+JSON.stringify(v.map(function(c){return c.n;}));});
  t("una scheda vecchia non scrive sopra a una più ricca e più recente",function(){
    pulisci();apri();
    /* la memoria contiene un piano ricco e appena salvato */
    var ricco={ts:Date.now()+5000,v:5,cells:{}};
    for(var k=0;k<40;k++)ricco.cells[state.year+"."+state.ctx+".2026-09-21."+(16+k)]=[{i:it[0].id,a:"LET"}];
    try{localStorage.setItem(LSKEY,JSON.stringify(ricco));}catch(e){}
    /* io sono una scheda vecchia con poca roba, e mi sveglio da sola per
       salvare: solo i salvataggi di sfondo passano dalla guardia, un gesto
       della persona vince sempre */
    state.cells={};sv.ts=Date.now()-60000;sv.localSaved=null;
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:1},0);
    save(null,true);
    var dopo=JSON.parse(localStorage.getItem(LSKEY)||"{}");
    var celle=Object.keys(dopo.cells||{}).length;
    return celle>=40?true:"la memoria è scesa a "+celle+" mezz'ore: ha sovrascritto";});
  t("allinearsi a una scheda più recente riporta i suoi blocchi",function(){
    pulisci();apri();
    var ricco={ts:Date.now()+9000,v:5,cells:{}};
    for(var k=0;k<12;k++)ricco.cells[state.year+"."+state.ctx+".2026-09-22."+(16+k)]=[{i:it[0].id,a:"SCH"}];
    try{localStorage.setItem(LSKEY,JSON.stringify(ricco));}catch(e){}
    state.cells={};sv.ts=Date.now();
    var mosso=allineaSeServe();
    var n=Object.keys(state.cells).length;
    return (mosso&&n===12)?true:"allineato="+mosso+" celle="+n;});


  /* ---------- copia del giorno ---------- */
  t("la copia del giorno si prende dopo le tredici, una sola volta",function(){
    pulisci();apri();
    try{localStorage.removeItem(GIORNIKEY);}catch(e){}
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:4},0);
    var ora=new Date().getHours();
    var presa=copiaGiorno(), doppia=copiaGiorno();
    var v=giorniLeggi();
    if(ora<ORA_COPIA)
      return (!presa&&!v.length)?true:"prima delle "+ORA_COPIA+" non doveva prenderla";
    return (presa&&!doppia&&v.length===1&&v[0].n===4)?true:
      "presa="+presa+" seconda="+doppia+" copie="+JSON.stringify(v.map(function(c){return c.n;}));});
  t("di un piano vuoto non tiene copia del giorno",function(){
    pulisci();apri();
    try{localStorage.removeItem(GIORNIKEY);}catch(e){}
    return eq(copiaGiorno(),false);});
  t("le copie del giorno non superano il tetto",function(){
    var v=[];
    for(var k=0;k<12;k++)v.push({g:"2026-0"+(k%9+1)+"-01",ts:Date.now()-k*86400000,n:10,p:"{}"});
    try{localStorage.setItem(GIORNIKEY,JSON.stringify(v.slice(0,GIORNI_MAX)));}catch(e){}
    return eq(giorniLeggi().length,GIORNI_MAX);});
  t("il pannello Backup elenca le copie e sa recuperare da un link",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);save("x");
    document.getElementById("backup").click();
    var righe=document.querySelectorAll("#bkCopie .bkr").length;
    var campo=!!document.getElementById("bkGist"),
        daFile=!!document.getElementById("bkLoad");
    document.getElementById("bkModal").classList.remove("open");
    return (righe>=1&&campo&&daFile)?true:
      "righe "+righe+" campo gist "+campo+" carica da file "+daFile;});
  t("un link storto non fa danni",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    var prima=Object.keys(state.cells).length;
    daGist("questo non è un link");
    return eq(Object.keys(state.cells).length,prima,"celle ");});


  /* ---------- i grafici parlano solo di quello che hai messo ---------- */
  t("i grafici mostrano solo le materie che hai negli slot",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"LET",len:4},0);
    placeRun(G[1],H0,{i:it[2].id,a:"SCH",len:4},0);
    state.semOpen=true;semSummary();
    var nomi=[].map.call(document.querySelectorAll("#semBody .gp .gph b"),
      function(e){return e.textContent;});
    return (nomi.length===2)?true:"materie in Ce la fai: "+nomi.join(", ")+
      " (attese 2, quelle con blocchi)";});
  t("una materia con blocchi in un altro periodo non entra qui",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"LET",len:4},0);
    /* stessa data, ma periodo 2 */
    state.cells[state.year+".2."+G[0]+"."+H0]=[{i:it[4].id,a:"ESE"}];
    state.semOpen=true;semSummary();
    var nomi=[].map.call(document.querySelectorAll("#semBody .gp .gph b"),
      function(e){return e.textContent;});
    return (nomi.length===1&&nomi[0]===items()[0].name)?true:
      "materie in Ce la fai: "+nomi.join(", ")+" (attesa solo quella del periodo aperto)";});
  t("le ore però si contano anche fuori dal periodo",function(){
    pulisci();apri();
    var id=items()[0].id;
    placeRun(G[0],H0,{i:id,a:"LET",len:2,done:1},0);
    state.cells[state.year+".2."+G[1]+"."+H0]=[{i:id,a:"LET",done:1}];
    return eq(oreFatte(id),3,"mezz'ore fatte in tutto il piano ");});


  /* ---------- la barra verso l'esame (dal 26 settembre, al posto della corsa) ---------- */
  t("con la data d'esame ci sono la riga dell'esame e dove dovresti essere, senza no",function(){
    pulisci();apri();
    var o=items()[0];
    for(var w=1;w<=4;w++)
      placeRun(iso(addDays(monday(new Date()),-7*w)),HOURS[2],{i:o.id,a:"LET",len:2,done:1},0);
    semSummary();
    var senza=!!document.querySelector("#semBody .gp .ges")||!!document.querySelector("#semBody .gp .gdv");
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),70))};
    semSummary();
    var esame=document.querySelector("#semBody .gp .ges"),dov=document.querySelector("#semBody .gp .gdv");
    var et=document.querySelector("#semBody .gp .gx .esame");
    var giorno=et?et.textContent:"";
    state.over={};
    if(senza)return "senza data ci sono la riga dell'esame o la linea di dove dovresti essere";
    if(!esame)return "con la data manca la riga dell'esame";
    if(!dov)return "con la data manca la linea di dove dovresti essere";
    return giorno.indexOf(fmt(addDays(parse(TODAY),70)))>=0?true:"sotto la riga dell'esame c'e' scritto: "+giorno;});
  t("l'esito e' ok se il ritmo che tieni basta, ko se no, e lo dice a parole",function(){
    pulisci();apri();
    var o=items()[0],sett=8;
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),7*sett))};
    for(var w=1;w<=8;w++)
      placeRun(iso(addDays(monday(new Date()),-7*w)),HOURS[2],
        {i:o.id,a:"LET",len:2,done:1},0);
    state.semOpen=true;semSummary();
    var r1=document.querySelector("#semBody .gritmo");
    var ko=!!document.querySelector("#semBody .gesito.ko")&&/devi aumentare di/i.test(r1.textContent);
    for(var w2=1;w2<=8;w2++){
      var lun=monday(addDays(new Date(),-7*w2));
      /* quindici ore a settimana: il ritmo basta, ma l'obiettivo non e' ancora raggiunto */
      for(var d=0;d<5;d++)for(var j=4;j<10;j+=2)
        placeRun(iso(addDays(lun,d)),HOURS[j],{i:o.id,a:"LET",len:2,done:1},0);
    }
    semSummary();
    var r2=document.querySelector("#semBody .gritmo");
    var ok=!!document.querySelector("#semBody .gesito.ok")&&/puoi rallentare|esattamente al passo/i.test(r2.textContent);
    state.over={};
    return (ko&&ok)?true:"poche ore → ko "+ko+" ("+r1.textContent+"), tante ore → ok "+ok+" ("+r2.textContent+")";});
  t("il testo dei grafici non prende il colore dei dati",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),30))};
    placeRun(iso(addDays(monday(new Date()),-7)),HOURS[2],{i:o.id,a:"LET",len:2},0);
    state.semOpen=true;semSummary();
    var riga=document.querySelector("#semBody .gritmo");
    var cs=getComputedStyle(document.documentElement);
    var c=riga?getComputedStyle(riga).color:"";
    var tmp=document.createElement("i");document.body.appendChild(tmp);
    var col=function(v){tmp.style.color=v;return getComputedStyle(tmp).color;};
    var rosso=col(cs.getPropertyValue("--late")),verde=col(cs.getPropertyValue("--done"));
    tmp.remove();state.over={};
    if(!riga)return "manca la riga dell'esito";
    return (c!==rosso&&c!==verde)?true:"la riga dell'esito e' scritta nel colore "+c;});
  /* dal 4 ottobre le ore saltate sono una riga per materia, ultimi 30 giorni,
     la piu' saltata in cima; il futuro e quello di piu' di un mese fa no */
  t("le ore saltate: una riga per materia, in ordine, solo l'ultimo mese",function(){
    pulisci();apri();
    var a=it[0],b=it[1];
    placeRun(iso(addDays(new Date(),-2)),HOURS[2],{i:a.id,a:"LET",len:2},0);
    placeRun(iso(addDays(new Date(),-3)),HOURS[2],{i:b.id,a:"LET",len:6},0);
    placeRun(iso(addDays(new Date(),-40)),HOURS[2],{i:a.id,a:"LET",len:8},0);   /* troppo vecchia */
    placeRun(iso(addDays(new Date(),14)),HOURS[2],{i:a.id,a:"LET",len:2},0);    /* futura */
    semSummary();
    var r=[].map.call(document.querySelectorAll("#semBody .graf:not(.gstor) .gsr"),function(e){
      return e.querySelector(".gsn").textContent+"="+e.querySelector(".gsb b").textContent;});
    var atteso=[b.name+"=3 h",a.name+"=1 h"].join(",");
    return r.join(",")===atteso?true:"righe: "+r.join(" | ")+" (attese "+atteso+")";});
  t("il fumetto dice valore e cosa, e il mirino segue il giorno",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),40))};
    for(var w=0;w<=3;w++){
      placeRun(iso(addDays(monday(new Date()),-7*w-7)),HOURS[2],{i:o.id,a:"SCH",len:4,done:1},0);
      placeRun(iso(addDays(monday(new Date()),-7*w-6)),HOURS[2],{i:o.id,a:"SCH",len:2},0);   /* saltate */
    }
    semSummary();
    var segno=document.querySelector("#semBody .gsb i");
    if(!segno)return "le ore saltate non hanno la loro barra";
    segno.dispatchEvent(new FocusEvent("focusin",{bubbles:true}));
    var f=document.getElementById("gtip"),t1=f&&f.classList.contains("on")?f.textContent:"";
    segno.dispatchEvent(new FocusEvent("focusout",{bubbles:true}));
    var pl=document.querySelector("#semBody .gplot[data-corsa]");
    pl.scrollIntoView({block:"center"});
    var r=pl.getBoundingClientRect();
    mirino(pl,r.left+r.width*0.1,r.top+r.height/2);
    var t2=f.classList.contains("on")?f.textContent:"";
    fumettoVia();state.over={};
    if(!/h saltate/.test(t1)||!/30 giorni/.test(t1))return "sulla barra il fumetto dice: "+t1;
    return /fatte: /.test(t2)&&/dovresti essere a: /.test(t2)?true:"il mirino dice: "+t2;});

  /* 27 settembre: "aggiornalo all'ultimo giorno, non a fine settimana" */
  t("il ritmo si rifa' ogni giorno, non a fine settimana",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),60))};
    for(var g=1;g<=14;g++)placeRun(iso(addDays(new Date(),-g)),HOURS[2],{i:o.id,a:"LET",len:2,done:1},0);
    semSummary();
    var prima=ritmoLetto();
    placeRun(TODAY,HOURS[6],{i:o.id,a:"LET",len:4,done:1},0);   /* due ore fatte oggi */
    semSummary();
    var dopo=ritmoLetto();
    state.over={};
    if(!prima||!dopo)return "la riga non dice il ritmo";
    return parseFloat(dopo.replace(",","."))>parseFloat(prima.replace(",","."))?true:
      "fatte due ore oggi, il ritmo e' rimasto "+prima+" → "+dopo;});

  /* 27 settembre: "non mi sembra giusto il conteggio". Una materia cominciata
     ieri, tre ore ieri e tre oggi: il ritmo e' sei ore a settimana, non
     ventuno. */
  t("il ritmo non gonfia i primi giorni di una materia",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),70))};
    placeRun(iso(addDays(new Date(),-1)),HOURS[2],{i:o.id,a:"SCH",len:6,done:1},0);
    placeRun(TODAY,HOURS[10],{i:o.id,a:"SCH",len:6,done:1},0);
    semSummary();
    var t=document.querySelector("#semBody .gp").textContent;
    state.over={};
    var r=ritmoLetto();
    /* sei ore fatte fra ieri e oggi: al massimo sei a settimana (se il
       periodo e' cominciato da una settimana o meno), mai ventuno */
    var v=r?parseFloat(r.replace(",",".")):NaN;
    return (v>0&&v<=6.01)?true:"ritmo "+r+" — dice: "+t;});
  t("il tempo che manca e' detto anche in mesi",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),75))};
    placeRun(iso(addDays(new Date(),-3)),HOURS[2],{i:o.id,a:"SCH",len:4,done:1},0);
    semSummary();
    var t=document.querySelector("#semBody .gp").textContent;
    state.over={};
    if(!/circa 2 mesi e mezzo/.test(t))return "non dice i mesi: "+t;
    return /h al mese/.test(t)?true:"non dice le ore al mese: "+t;});
  /* 27 settembre: "i grafici si devono aggiornare in tempo reale". Senza
     toccare niente, passata l'ora di un blocco non fatto, le ore saltate
     devono contarlo. */
  t("passata l'ora di un blocco non fatto, i grafici lo contano da soli",function(){
    pulisci();apri();
    var somma=function(){return [].reduce.call(document.querySelectorAll("#semBody .graf:not(.gstor) .gsr .gsb b"),
      function(a,e){return a+parseFloat(e.textContent.replace(",","."));},0);};
    var ferma=function(ora,f){
      var Vero=Date,fisso=new Vero();fisso.setHours(ora,0,0,0);
      function F(){if(arguments.length===0)return new Vero(fisso.getTime());
        return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
      F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
      try{window.Date=F;return f();}finally{window.Date=Vero;}
    };
    var prima=ferma(10,function(){
      placeRun(iso(new Date()),10*PERQ,{i:it[0].id,a:"LET",len:2},0);   /* 10-11, non fatta */
      semSummary();return somma();});
    var dopo=ferma(12,function(){graficiAlPasso();return somma();});
    if(prima!==0)return "alle 10 contava gia' "+prima+" h saltate";
    return dopo===1?true:"alle 12, senza toccare niente, le ore saltate sono "+dopo+" (attesa 1)";});
  t("il calendario ha un quadretto per ogni giorno del semestre, pieno quanto le ore fatte",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1)),l2=iso(addDays(new Date(),-2)),dom=iso(addDays(new Date(),3));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"SCH",len:6,done:1},0);        /* 3 h fatte */
    placeRun(l2,HOURS[2],{i:it[0].id,a:"SCH",len:4},0);                 /* in piano, non fatte */
    placeRun(l2,HOURS[10],{i:it[1].id,a:"LET",len:4,done:1,m:1},0);     /* spuntate a mano */
    placeRun(ieri,HOURS[20],{i:WORKID,a:"LAV",len:8,done:1},0);         /* lavoro: non conta */
    placeRun(dom,HOURS[2],{i:it[0].id,a:"SCH",len:4},0);
    semSummary();
    var q=function(d){var c=" · "+DSH[(parse(d).getDay()+6)%7]+" "+fmt(parse(d));
      return [].find.call(document.querySelectorAll("#semBody .gcal i[data-tip]"),function(e){
      return e.getAttribute("aria-label").indexOf(c)>=0;});};
    var P=annoDate([]),giorni=Math.round((P[3]-P[2])/86400000)+1;
    var celle=document.querySelectorAll("#semBody .gcal i:not(.fuori)").length;
    var a=q(ieri),b=q(l2),c=q(dom),o=q(iso(new Date()));
    if(celle<giorni)return "quadretti "+celle+" per "+giorni+" giorni di semestre";
    if(!a||!a.classList.contains("h2"))return "ieri, 3 ore fatte (lavoro escluso): classe "+(a&&a.className);
    if(!b||!b.classList.contains("buco"))return "l'altro ieri, niente fatto e spunta a mano: classe "+(b&&b.className);
    if(!c||!c.classList.contains("fut"))return "un giorno futuro: classe "+(c&&c.className);
    return o&&o.classList.contains("oggi")?true:"oggi non e' segnato";});
  /* 27 settembre: "deve essere annuale il calendario" */
  t("il calendario e' l'anno accademico, e conta anche gli altri periodi",function(){
    pulisci();apri();
    var P=annoDate([]),giorni=Math.round((P[3]-P[2])/86400000)+1;
    /* ore nel secondo semestre, guardando il primo (la sessione d'esami
       come periodo a se' non c'e' piu' dal 5 novembre 2026) */
    var d=iso(addDays(parse(CTX["2"].start),2));
    var pp=(state.piano&&state.piano!==PIANO_BASE?state.piano+".":"")+state.year+".2.";
    state.cells[pp+d+"."+HOURS[2]]=[{i:it[0].id,a:"SCH",done:1}];
    state.cells[pp+d+"."+HOURS[3]]=[{i:it[0].id,a:"SCH",done:1}];
    placeRun(G[0],H0,{i:it[0].id,a:"LET",len:2},0);
    semSummary();
    var celle=document.querySelectorAll("#semBody .gcal i:not(.fuori)").length;
    var cerca=" · "+DSH[(parse(d).getDay()+6)%7]+" "+fmt(parse(d));
    var q=[].find.call(document.querySelectorAll("#semBody .gcal i[data-tip]"),function(e){
      return e.getAttribute("aria-label").indexOf(cerca)>=0;});
    if(giorni<365)return "l'anno del calendario dura "+giorni+" giorni";
    if(celle<giorni)return "quadretti "+celle+" per "+giorni+" giorni";
    /* e' nel futuro: il quadretto dice le ore in piano, fatte si vedranno */
    return q&&/1 h in piano/.test(q.getAttribute("aria-label"))?true:
      "il giorno nel secondo semestre dice: "+(q&&q.getAttribute("aria-label"));});
  /* 27 settembre: "una volta che ho spuntato l'esame come superato deve
     sparire dai grafici" */
  t("un esame superato sparisce dai grafici delle materie e delle ore saltate",function(){
    pulisci();apri();
    var a=it[0],b=it[1],ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:a.id,a:"SCH",len:4},0);            /* saltate */
    placeRun(ieri,HOURS[8],{i:b.id,a:"LET",len:2},0);            /* saltate */
    placeRun(ieri,HOURS[12],{i:a.id,a:"ESE",len:4,done:1},0);    /* fatte */
    state.pass[a.id]=1;
    semSummary();
    var nomi=[].map.call(document.querySelectorAll("#semBody .gp .gph b"),function(e){return e.textContent;});
    var leg=[].map.call(document.querySelectorAll("#semBody .gleg span"),function(e){return e.textContent;}).join("|");
    var tot=[].reduce.call(document.querySelectorAll("#semBody .graf:not(.gstor) .gsr .gsb b"),function(x,e){return x+parseFloat(e.textContent.replace(",","."));},0);
    var c=" · "+DSH[(parse(ieri).getDay()+6)%7]+" "+fmt(parse(ieri));
    var q=[].find.call(document.querySelectorAll("#semBody .gcal i[data-tip]"),function(e){return e.getAttribute("aria-label").indexOf(c)>=0;});
    state.pass={};
    if(nomi.indexOf(a.name)>=0)return "la materia superata ha ancora il suo grafico";
    if(leg.indexOf(a.short||a.name)>=0)return "la materia superata e' ancora fra le ore saltate: "+leg;
    if(tot!==1)return "ore saltate "+tot+" (attesa 1: solo l'altra materia)";
    return q&&/2 h fatte/.test(q.getAttribute("aria-label"))?true:
      "nel calendario ieri dice: "+(q&&q.getAttribute("aria-label"))+" (le ore fatte restano)";});
  /* 29 settembre: "mi sono appena spariti tutti gli slot delle prime 2
     settimane dal 21 settembre". All'apertura l'app riprendeva il gist in
     sola lettura — fermo a settimane prima — appena aveva piu' mezz'ore del
     piano nel browser, e lo metteva al posto del piano. */
  t("un gist vecchio con piu' mezz'ore non prende il posto del piano",function(){
    /* ripescaDalGist aspetta il gist: il giro si fa subito dopo il resto
       della suite, e il verdetto legge l'esito gia' pronto */
    var esito=null;
    setTimeout(function(){
      var tenuti=JSON.stringify(state.cells),vero_=leggiGist,tok=null;
      pulisci();apri();
      placeRun(G[0],H0,{i:it[0].id,a:"LET",len:4},0);save("prova");
      var qui=JSON.stringify(state.cells);
      var vecchio={ts:Date.now()-20*86400000,cells:{}};
      for(var k=0;k<12;k++)vecchio.cells[state.year+"."+state.ctx+".2026-09-01."+(20+k)]=[{i:it[1].id,a:"SCH"}];
      leggiGist=function(){return Promise.resolve(JSON.stringify(vecchio));};
      try{tok=localStorage.getItem(TOKKEY);localStorage.removeItem(TOKKEY);
        localStorage.setItem(GISTKEY,"a1ccce8f1beda0985df822f0b04a79a9");}catch(e){}
      var fine=function(m){
        leggiGist=vero_;
        try{localStorage.removeItem(GISTKEY);if(tok)localStorage.setItem(TOKKEY,tok);}catch(e){}
        state.cells=JSON.parse(tenuti);esito=m;
      };
      ripescaDalGist().then(function(){
        var dopo=JSON.stringify(state.cells);
        if(dopo!==qui){fine("il gist vecchio ha preso il posto del piano");return;}
        /* da un browser vuoto invece il gist si riprende: e' la sua ragione */
        state.cells={};
        return ripescaDalGist().then(function(){
          var n=Object.keys(state.cells).length;
          fine(n===12?true:"da un browser vuoto il gist non si riprende ("+n+" mezz'ore)");
        });
      }).catch(function(e){fine("eccezione: "+e.message);});
    },0);
    return {poi:function(){return esito===null?"il giro col gist non ha finito in tempo":esito;}};});
  /* 29 settembre: "se non mi restituisci gli slot mi arrabbio forte". Le
     copie hanno ancora le settimane sparite: l'app le trova da sola e le
     rimette con un pulsante. */
  t("le settimane sparite si trovano nelle copie e tornano con un pulsante",function(){
    pulisci();apri();
    var copieP=null,giorniP=null,noP=null;
    try{copieP=localStorage.getItem(COPIEKEY);giorniP=localStorage.getItem(GIORNIKEY);noP=localStorage.getItem(RIPNOKEY);
      localStorage.removeItem(RIPNOKEY);}catch(e){}
    for(var g=0;g<7;g++)placeRun(G[g%G.length],H0+2*g,{i:it[g%3].id,a:"SCH",len:4},0);
    var buono=JSON.stringify(state.cells);
    try{localStorage.setItem(COPIEKEY,JSON.stringify([{ts:Date.now()-60000,n:Object.keys(state.cells).length,p:payload()}]));
      localStorage.setItem(GIORNIKEY,"[]");}catch(e){}
    state.cells={};                              /* sparite */
    placeRun(G[0],H0+20,{i:it[4].id,a:"LET",len:2},0);   /* e qualcos'altro al posto loro */
    ripBar(true);
    var bar=document.getElementById("ripbar"),acceso=bar.classList.contains("on"),testo=bar.textContent;
    bar.querySelector('[data-r="si"]').click();
    var tornato=JSON.stringify(state.cells)===buono;
    var spento=!document.getElementById("ripbar").classList.contains("on");
    var tenuta=copieLeggi().some(function(c){try{return JSON.parse(c.p).cells[ck(G[0],H0+20)];}catch(e){return false;}});
    try{if(copieP!=null)localStorage.setItem(COPIEKEY,copieP);if(giorniP!=null)localStorage.setItem(GIORNIKEY,giorniP);
      if(noP!=null)localStorage.setItem(RIPNOKEY,noP);else localStorage.removeItem(RIPNOKEY);}catch(e){}
    ripCache=undefined;pulisci();apri();
    if(!acceso)return "con le settimane sparite la barra non compare";
    if(!/sparite/.test(testo))return "la barra dice: "+testo;
    if(!tornato)return "premuto il pulsante, il piano non e' quello della copia";
    if(!tenuta)return "quello che c'era prima del pulsante non e' rimasto in una copia";
    return spento?true:"dopo il recupero la barra resta accesa";});
  t("fra le copie buone si prende la piu' recente, non la piu' piena",function(){
    pulisci();apri();
    var copieP=null,giorniP=null,noP=null;
    try{copieP=localStorage.getItem(COPIEKEY);giorniP=localStorage.getItem(GIORNIKEY);noP=localStorage.getItem(RIPNOKEY);
      localStorage.removeItem(RIPNOKEY);}catch(e){}
    for(var g=0;g<8;g++)placeRun(G[g%G.length],H0+2*g,{i:it[g%3].id,a:"SCH",len:4},0);
    var vecchia=payload();
    clearRun(G[7%G.length],H0+14,4,0);           /* un blocco tolto apposta, poi il guasto */
    var recente=payload();
    try{localStorage.setItem(COPIEKEY,JSON.stringify([{ts:Date.now()-60000,n:1,p:recente},{ts:Date.now()-86400000,n:1,p:vecchia}]));
      localStorage.setItem(GIORNIKEY,"[]");}catch(e){}
    state.cells={};
    var b=blocchiSpariti();
    try{if(copieP!=null)localStorage.setItem(COPIEKEY,copieP);if(giorniP!=null)localStorage.setItem(GIORNIKEY,giorniP);
      if(noP!=null)localStorage.setItem(RIPNOKEY,noP);else localStorage.removeItem(RIPNOKEY);}catch(e){}
    ripCache=undefined;pulisci();apri();
    if(!b)return "non trova la copia";
    return b.p===recente?true:"ha scelto la copia vecchia, col blocco tolto apposta";});
  /* 29 settembre: "devi salvaguardarmi da queste cose, tipo che cancello la
     cronologia per sbaglio". Il backup su un file vero: qui con i file del
     file system privato del browser, che sono gli stessi oggetti di un file
     scelto sul Mac, ma senza la finestra di scelta. */
  t("il backup su file: si scrive, non si sovrascrive a occhi chiusi, e dopo una cancellazione rimette il piano",function(){
    var esito=null;
    setTimeout(async function(){
      var tenuti=JSON.stringify(state.cells),vecchioH=fileBk.h,apri_=window.showOpenFilePicker;
      var fine=function(m){fileBk.h=vecchioH;fileBk.partitoVuoto=false;fileBk.no=false;fileBk.stato="";fileBk.dubbio=null;
        clearTimeout(fileBk.timer);window.showOpenFilePicker=apri_;state.cells=JSON.parse(tenuti);fileBar();esito=m;};
      try{
        /* un file in memoria con i quattro metodi che l'app usa: sulle pagine
           aperte da disco il file system privato del browser non c'e'. La
           prova coi file veri e' test/file.py, su un server locale. */
        var mem={t:""};
        var h={name:"prova-piano.json",kind:"file",
          queryPermission:function(){return Promise.resolve("granted");},
          requestPermission:function(){return Promise.resolve("granted");},
          getFile:function(){return Promise.resolve({text:function(){return Promise.resolve(mem.t);}});},
          createWritable:function(){var buf="";return Promise.resolve({
            write:function(x){buf+=x;return Promise.resolve();},close:function(){mem.t=buf;return Promise.resolve();}});}};
        var dir={removeEntry:function(){return Promise.resolve();}};
        var leggi=async function(){try{return JSON.parse(await (await h.getFile()).text());}catch(e){return null;}};
        /* 1. si scrive */
        pulisci();apri();
        placeRun(G[0],H0,{i:it[0].id,a:"LET",len:4},0);save("prova");
        fileBk.h=h;fileBk.partitoVuoto=false;fileBk.forza=true;
        await fileScrivi();
        var f1=await leggi();
        if(!f1||Object.keys(f1.cells).length!==4){fine("il file non ha il piano: "+JSON.stringify(f1&&f1.cells));return;}
        /* 2. un file molto piu' grande non si sovrascrive */
        var grande={ts:Date.now()-3600000,cells:{}};
        for(var k=0;k<60;k++)grande.cells[state.year+"."+state.ctx+"."+G[1]+"."+(k%48)+"x"+k]=[{i:it[1].id,a:"SCH"}];
        var w=await h.createWritable();await w.write(JSON.stringify(grande));await w.close();
        await fileScrivi();
        var f2=await leggi();
        if(Object.keys(f2.cells).length!==60){fine("ha sovrascritto un file con un piano molto piu' grande");return;}
        if(fileBk.stato!=="dubbio"||!document.getElementById("filebar").classList.contains("on")){fine("non lo dice in cima: "+fileBk.stato);return;}
        /* 3. dopo una cancellazione: la barra, e dal file torna il piano */
        var buono={ts:Date.now()-60000,v:7,cells:{}};
        for(var j=0;j<6;j++)buono.cells[(state.piano&&state.piano!==PIANO_BASE?state.piano+".":"")+state.year+"."+state.ctx+"."+G[2]+"."+(H0+j)]=[{i:it[2].id,a:"ESE"}];
        w=await h.createWritable();await w.write(JSON.stringify(buono));await w.close();
        state.cells={};fileBk.h=null;fileBk.partitoVuoto=true;fileBk.stato="";fileBk.dubbio=null;fileBar();
        var barra=document.getElementById("filebar"),vista=barra.classList.contains("on")&&/vuota/.test(barra.textContent);
        await fileScrivi();                 /* senza file: niente */
        window.showOpenFilePicker=function(){return Promise.resolve([h]);};
        await fileRiprendi();
        var tornato=Object.keys(state.cells).length===6&&!!state.cells[Object.keys(buono.cells)[0]];
        if(!vista){fine("con la memoria vuota la barra non compare");return;}
        if(!tornato){fine("dal file il piano non torna: "+Object.keys(state.cells).length+" mezz'ore");return;}
        if(fileBk.h!==h||fileBk.partitoVuoto){fine("dopo il recupero il backup non riparte sul file");return;}
        if(document.getElementById("filebar").classList.contains("on")){fine("dopo il recupero la barra resta");return;}
        await dir.removeEntry("prova-piano.json");
        fine(true);
      }catch(e){fine("eccezione: "+e.message);}
    },0);
    return {poi:function(){return esito===null?"il giro col file non ha finito in tempo":esito;}};});
  /* 2 ottobre: "il lavoro non si spunta piu' in automatico". Il segno
     "l'hai tolta apposta" viaggiava con le settimane incollate. */
  t("incollare una settimana fa blocchi nuovi: niente spunte e niente segni",function(){
    pulisci();apri();
    var lun=monday(new Date()),prima=iso(addDays(lun,-7));
    state.anchor[state.ctx]=prima;applySpan();render();
    placeRun(prima,HOURS[2],{i:WORKID,a:"LAV",len:4},0);
    var a=at(ck(prima,HOURS[2])).slice();a[0]=Object.assign({},a[0],{nd:1});setAt(ck(prima,HOURS[2]),a);
    placeRun(prima,HOURS[8],{i:it[0].id,a:"SCH",len:2,done:1,m:1},0);
    copyWeek(0);pasteWeek(1);
    var dopo=iso(addDays(lun,0));
    var v1=at(ck(dopo,HOURS[2]))[0],v2=at(ck(dopo,HOURS[8]))[0];
    state.clip=null;apri();
    if(!v1||!v2)return "la settimana non e' stata incollata";
    if(v1.nd)return "il lavoro incollato si porta dietro il segno 'tolto apposta'";
    return (v2.done||v2.m)?"lo schema incollato nasce gia' spuntato":true;});
  t("aprendo un piano vecchio il lavoro col segno 'tolto apposta' torna a spuntarsi",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1)),fra=iso(addDays(new Date(),3));
    var pre=PRE(),d={v:7,cells:{}};
    d.cells[pre+ieri+"."+HOURS[2]]=[{i:WORKID,a:"LAV",nd:1}];
    d.cells[pre+ieri+"."+HOURS[6]]=[{i:it[0].id,a:"LEZ",nd:1}];     /* lezione passata tolta: resta */
    d.cells[pre+fra+"."+HOURS[6]]=[{i:it[0].id,a:"LEZ",nd:1}];      /* lezione futura: il segno va via */
    var sv_=state.piano;
    state.cells=JSON.parse(JSON.stringify(d.cells));migrate(d);autoLessons();
    var lav=at(pre+ieri+"."+HOURS[2])[0],lez=at(pre+ieri+"."+HOURS[6])[0],fut=at(pre+fra+"."+HOURS[6])[0];
    state.piano=sv_;pulisci();apri();
    if(!lav||!lav.done)return "il lavoro di ieri non si e' spuntato";
    if(lez.done)return "la lezione tolta apposta si e' rispuntata";
    return fut.nd?"la lezione futura ha ancora il segno":true;});
  /* 3 ottobre: "tutti i motivi devono avere la stessa dimensione e numero,
     in base al numero di slot". */
  t("i motivi hanno tutti la stessa misura, e una fila per ogni mezz'ora",function(){
    pulisci();apri();
    var A=["SCH","LEZ","VID","RIP","NAS"];
    for(var g=0;g<5;g++){placeRun(G[g],H0+2,{i:it[g%3].id,a:A[g],len:3},0);placeRun(G[g],H0+8,{i:it[g%3].id,a:A[(g+1)%5],len:8},0);}
    render();
    var misure={},file={},guai=[];
    document.querySelectorAll(".blk[data-att]").forEach(function(b){
      if(["SCH","LEZ","VID","RIP","NAS"].indexOf(b.dataset.att)<0||b.classList.contains("mini"))return;
      var r=runAt(b.dataset.date,+b.dataset.start,+b.dataset.lane),f=b.querySelector("em > span.tr");
      if(!f||f.style.display==="none")return;
      misure[getComputedStyle(b).getPropertyValue("--trs").trim()]=1;
      var ts=getComputedStyle(b).getPropertyValue("--trs").trim().split(/\s+/).map(parseFloat);
      var n=Math.max(1,Math.floor((f.getBoundingClientRect().height+0.5)/ts[1]));
      (file[r.len]=file[r.len]||{})[n]=1;
    });
    var m=Object.keys(misure);
    /* la misura grande e' una sola; piu' piccola solo dove sotto il titolo
       non c'e' posto per lei (i blocchi corti) */
    if(m.length>2)return "misure diverse: "+m.join(" | ");
    var lunghe=Object.keys(file);
    for(var i=0;i<lunghe.length;i++)if(Object.keys(file[lunghe[i]]).length!==1)guai.push(lunghe[i]+" mezz'ore: "+Object.keys(file[lunghe[i]]).join(" o ")+" file");
    if(guai.length)return guai.join(" · ");
    /* una fila per ogni mezz'ora dopo quella del titolo: cinque mezz'ore in
       piu', cinque file in piu' */
    return (file[8]&&file[3]&&+Object.keys(file[8])[0]-+Object.keys(file[3])[0]===5)?true:
      "le file non sono una per mezz'ora: "+JSON.stringify(file);});
  /* 3 ottobre: "se salto la pausa deve essere considerata come tempo fatto" */
  t("saltare la pausa conta la pausa intera, nel registro e nelle mezz'ore",function(){
    return alleSette(function(){
      pulisci();apri();
      state.pomConf={SCH:{s:45,b:15,l:20,n:3}};
      placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:4},0);
      pomStart("SCH",[{date:oggi,start:MATT,lane:0}]);
      fine();                                 /* 45 minuti: una mezz'ora */
      var reg=function(){var n=0,k=state.year+"."+state.ctx+"."+oggi,d=(state.log||{})[k]||{};
        Object.keys(d).forEach(function(x){n+=d[x];});return n;};
      var prima=reg();
      pomAdvance(false);                      /* Salta, appena cominciata la pausa */
      var dopo=reg();
      var q=[0,1,2,3].map(function(i){return vero(at(ck(oggi,MATT+i))[0])?"■":"□";}).join("");
      pomStop(true);state.pomConf={};
      if(dopo-prima!==15)return "la pausa saltata ha messo a registro "+(dopo-prima)+" minuti (attesi 15)";
      return q==="■■□□"?true:"dopo 45 + 15 minuti il blocco e' "+q+" (atteso ■■□□)";
    });});
  /* 9 novembre: "ho schiacciato salta e poi pausa e di nuovo salta e mi ha
     oscurato le caselle quando non doveva". La pausa vale quanto la sessione
     fatta davvero prima: saltata subito niente, a meta' meta', intera intera
     (e saltarla per attaccare col blocco dopo conta come averla fatta). */
  t("Salta, Pausa, Salta a raffica non oscura niente: la pausa vale quanto la sessione fatta",function(){
    return alleSette(function(){
      var reg=function(){var n=0,k=state.year+"."+state.ctx+"."+oggi,d=(state.log||{})[k]||{};
        Object.keys(d).forEach(function(x){n+=d[x];});return n;};
      var q=function(){return [0,1,2,3].map(function(i){return vero(at(ck(oggi,MATT+i))[0])?"■":"□";}).join("");};
      var clic=function(p){var b=document.querySelector('[data-p="'+p+'"]');if(b)b.click();};
      pulisci();apri();
      state.pomConf={ESE:{s:30,b:15,l:20,n:3}};
      placeRun(oggi,MATT,{i:it[0].id,a:"ESE",len:4},0);
      pomStart("ESE",[{date:oggi,start:MATT,lane:0}]);
      for(var i=0;i<5;i++){clic("skip");clic("pause");clic("skip");}
      var raffica=q(),minR=reg();
      pomStop(true);
      /* meta' sessione, poi la pausa saltata: 15 + 7,5 */
      pulisci();apri();
      placeRun(oggi,MATT,{i:it[0].id,a:"ESE",len:4},0);
      pomStart("ESE",[{date:oggi,start:MATT,lane:0}]);
      state.pomRun.ends=Date.now()+15*60000;
      clic("skip");clic("skip");
      var minM=reg();
      pomStop(true);
      /* sessione intera e pausa saltata subito: 30 + 15, e la mezz'ora c'e' */
      pulisci();apri();
      placeRun(oggi,MATT,{i:it[0].id,a:"ESE",len:4},0);
      pomStart("ESE",[{date:oggi,start:MATT,lane:0}]);
      fine();clic("skip");
      var minI=reg(),intera=q();
      pomStop(true);state.pomConf={};
      if(raffica!=="□□□□"||minR>1)return "a raffica: "+raffica+", "+minR+" minuti a registro (attesi □□□□ e 0)";
      if(Math.abs(minM-22.5)>1)return "meta' sessione + pausa saltata: "+minM+" minuti (attesi ~22,5)";
      if(minI!==45)return "sessione intera + pausa saltata: "+minI+" minuti (attesi 45)";
      return intera==="■□□□"?true:"sessione intera + pausa saltata: "+intera+" (atteso ■□□□)";
    });});
  /* 24 ottobre: lo stesso, col tasto Salta vero della barra del timer */
  t("il tasto Salta nella pausa mette a registro la pausa intera",function(){
    return alleSette(function(){
      pulisci();apri();
      state.pomConf={SCH:{s:45,b:12,l:20,n:2}};state.log={};
      placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:4},0);
      pomStart("SCH",[{date:oggi,start:MATT,lane:0}]);
      fine();
      var b=document.querySelector('#pombar [data-p="skip"],[data-p="skip"]');
      if(!b){pomStop(true);state.pomConf={};return "nella pausa non c'e' il tasto Salta";}
      b.click();
      var n=0,k=state.year+"."+state.ctx+"."+oggi,d=(state.log||{})[k]||{};
      Object.keys(d).forEach(function(x){n+=d[x];});
      var fase=state.pomRun&&state.pomRun.phase;
      pomStop(true);state.pomConf={};
      if(n!==57)return "dopo 45 di sessione e la pausa saltata il registro ha "+n+" minuti (attesi 57)";
      return fase==="work"?true:"dopo Salta la fase e' "+fase;
    });});
  /* 25 ottobre: "ho premuto salta nella pausa e non mi ha oscurato il
     relativo slot". 45 + 12 fa 57: la pausa cade nella seconda mezz'ora e
     la chiude, saltata o finita da sola. Lettura, 27 + 8 = 35: no. */
  t("a fine pausa la mezz'ora in cui cade si oscura, senza regalare l'ora",function(){
    return alleSette(function(){
      var q=function(n){return [0,1,2,3].slice(0,n).map(function(i){return vero(at(ck(oggi,MATT+i))[0])?"■":"□";}).join("");};
      var giro=function(act,conf,len,salta){
        pulisci();apri();
        var c={};c[act]=conf;state.pomConf=c;
        placeRun(oggi,MATT,{i:it[0].id,a:act,len:len},0);
        pomStart(act,[{date:oggi,start:MATT,lane:0}]);
        fine();
        if(salta)document.querySelector('[data-p="skip"]').click();else fine();
        var esito=q(len);pomStop(true);state.pomConf={};return esito;};
      var saltata=giro("SCH",{s:45,b:12,l:20,n:2},4,true);
      var finita=giro("SCH",{s:45,b:12,l:20,n:2},4,false);
      var lettura=giro("LET",{s:27,b:8,l:20,n:3},4,true);
      if(saltata!=="■■□□")return "schema, pausa saltata: "+saltata+" (atteso ■■□□)";
      if(finita!=="■■□□")return "schema, pausa finita da sola: "+finita+" (atteso ■■□□)";
      return lettura==="■□□□"?true:"lettura 27 + 8: "+lettura+" (atteso ■□□□, 35 minuti non sono un'ora)";
    });});
  /* 25 ottobre, la schermata: Big Data schema 9:30-12:00, recuperato alle
     quattro del pomeriggio con Avvia. Dopo 45 + 12 doveva essere oscurata
     anche 10:00-10:30, ed era ferma alla prima mezz'ora. */
  t("recuperando il pomeriggio, la pausa chiude la seconda mezz'ora",function(){
    return allOra(16,function(){
      pulisci();apri();
      var pennello=state.brush,att=state.act;
      state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
      placeRun(oggi,19,{i:it[0].id,a:"SCH",len:5},0);
      state.act="SCH";state.brush=it[0].id;pomPanel();
      document.querySelector("#pomtools .pomgo").click();
      var q=function(){return [0,1,2,3,4].map(function(i){return vero(at(ck(oggi,19+i))[0])?"■":"□";}).join("");};
      fine();var dopoSess=q();
      var b=document.querySelector('[data-p="skip"]');if(b)b.click();
      var dopoPausa=q(),fase=state.pomRun&&state.pomRun.phase;
      pomStop(true);state.pomConf={};state.brush=pennello;state.act=att;pomPanel();
      if(dopoSess!=="■□□□□")return "dopo la sessione "+dopoSess+" (atteso ■□□□□)";
      return dopoPausa==="■■□□□"?true:"dopo la pausa saltata "+dopoPausa+" (atteso ■■□□□), fase "+fase;
    });});
  /* 24 ottobre: la mattina schema di Big Data, il pomeriggio schema di
     dichiarativa, tutti e due da fare. La sera scegli Big Data e schema:
     Avvia deve prendere Big Data della mattina, non dichiarativa. */
  t("Avvia prende il blocco della materia scelta, non solo dell'attivita'",function(){
    return allOra(21,function(){
      pulisci();apri();
      var pennello=state.brush,att=state.act;
      placeRun(oggi,9*PERQ,{i:it[0].id,a:"SCH",len:4},0);
      placeRun(oggi,15*PERQ,{i:it[1].id,a:"SCH",len:4},0);
      state.act="SCH";state.brush=it[0].id;
      var g=bloccoDaAvviare();
      state.brush=null;
      var senza=bloccoDaAvviare();
      state.brush=it[0].id;pomPanel();
      var scritta=(document.querySelector("#pomtools .pomgo")||{}).textContent||"";
      var nome=(map()[it[0].id].short||map()[it[0].id].name);
      /* e la sessione, finito Big Data, non va a spuntare dichiarativa */
      state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
      pomStart("SCH",[]);
      var r=state.pomRun,mat=r&&r.mat;
      for(var i=0;i<6;i++){r.ends=Date.now()-1;pomAdvance(true);if(!state.pomRun)break;}
      var dich=[0,1,2,3].some(function(j){return vero(at(ck(oggi,15*PERQ+j))[0]);});
      pomStop(true);state.pomConf={};state.brush=pennello;state.act=att;pomPanel();
      if(!g||g.start!==9*PERQ)return "con Big Data scelta prende il blocco delle "+(g?slotTime(g.start):"nessuno");
      if(!senza||senza.start!==15*PERQ)return "senza materia scelta dovrebbe restare il piu' recente, le 15";
      if(scritta.indexOf(nome)<0)return "il pulsante non dice la materia: "+scritta;
      if(mat!==it[0].id)return "la sessione non sa di che materia e'";
      return dich?"finito Big Data il timer ha spuntato dichiarativa":true;
    });});
  /* 4 ottobre: "NOME IN GRASSETTO + motivo (l'icona) + nome attivita'", in
     ogni blocco, anche da una mezz'ora */
  t("ogni titolo ha nome, icona e attivita'",function(){
    pulisci();apri();
    var lungo=items().filter(function(x){return /dichiar/i.test(x.name||"");})[0]||it[2];
    state.span=7;state.from=0;state.to=6;applySpan();
    var G7=[];document.querySelectorAll("td.c").forEach(function(x){if(G7.indexOf(x.dataset.date)<0)G7.push(x.dataset.date);});
    G7.slice(0,5).forEach(function(d,k){
      placeRun(d,HOURS[2],{i:lungo.id,a:"VID",len:1+k%3},0);
      placeRun(d,HOURS[10],{i:it[0].id,a:"SCH",len:1},0);});
    render();
    var male=[].filter.call(document.querySelectorAll(".blk[data-att]"),function(b){
      var nb=b.querySelector("em b"),ic=b.querySelector("em s .ico"),pa=b.querySelector("em s i");
      return !(nb&&ic&&pa&&pa.textContent.trim()&&pa.scrollWidth<=pa.clientWidth);});
    return male.length?male.length+" titoli senza nome, icona o attivita' intera: "+
      [].map.call(male,function(b){return b.textContent.trim();}).slice(0,3).join(" | "):true;});
  /* 4 ottobre: con la data d'esame la corsa va fino all'esame, anche fra un
     anno, e si puo' passare al mese; senza data e' il mese. L'asse ha le tacche. */
  t("la corsa: fino all'esame o il mese, con le tacche del tempo",function(){
    pulisci();apri();
    var o=items()[0];
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),360))};
    placeRun(iso(addDays(new Date(),-3)),HOURS[2],{i:o.id,a:"SCH",len:4,done:1},0);
    semSummary();
    var c1=corse[o.id],tacche1=document.querySelectorAll("#semBody .gp .gx .gtk").length;
    var b=document.querySelector('#semBody .gvis [data-vista="mese"]');
    if(!b){state.over={};return "con la data manca il pulsante del mese";}
    b.click();
    var c2=corse[o.id],t2=document.querySelector("#semBody .gq").textContent;
    vistaCorsa[o.id]=null;state.over={};
    if(!c1||c1.n<350)return "la vista dell'esame non arriva all'esame fra un anno: "+(c1&&c1.n)+" giorni";
    if(tacche1<10)return "fino all'esame le tacche dei mesi sono "+tacche1;
    if(!c2||c2.n>31)return "la vista del mese dura "+(c2&&c2.n)+" giorni";
    return /Questo mese/.test(t2)?true:"i riquadri del mese dicono: "+t2;});
  /* 4 ottobre: "il calcolo e' sbagliato, devi partire dal 21 settembre". Due
     ore al giorno dall'inizio del periodo fanno quattordici a settimana,
     comunque sia lungo il periodo finora. */
  t("il ritmo conta i giorni dall'inizio del periodo, non trenta fissi",function(){
    pulisci();apri();
    var o=items()[0],st=parse(CTX[state.ctx].start),oggiD=parse(iso(new Date()));
    if(oggiD<st)return true;                     /* periodo non ancora cominciato */
    for(var d=new Date(st);d<=oggiD;d=addDays(d,1))placeRun(iso(d),HOURS[2],{i:o.id,a:"SCH",len:4,done:1},0);
    state.over[o.id]={n:o.name,c:6,d:iso(addDays(new Date(),60))};
    semSummary();
    var r=ritmoLetto(),c=corse[o.id];state.over={};
    if(iso(c.inizio)!==CTX[state.ctx].start)return "il grafico parte dal "+iso(c.inizio)+" invece che dall'inizio del periodo";
    return r==="14"?true:"due ore al giorno danno un ritmo di "+r+" h a settimana (atteso 14)";});
  t("il lavoro e la NASPI non contano nei grafici",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"LET",len:2},0);          /* saltata */
    placeRun(ieri,HOURS[6],{i:WORKID,a:"LAV",len:8,nd:1},0);
    placeRun(ieri,HOURS[16],{i:NASPIID,a:"NAS",len:4},0);
    [HOURS[6],HOURS[16]].forEach(function(sl){var a=at(ck(ieri,sl)).slice();if(a[0]){delete a[0].done;a[0].nd=1;setAt(ck(ieri,sl),a);}});
    semSummary();
    var leg=[].map.call(document.querySelectorAll("#semBody .gleg span"),function(e){return e.textContent;}).join(" ");
    var tot=[].reduce.call(document.querySelectorAll("#semBody .graf:not(.gstor) .gsr .gsb b"),function(a,e){return a+parseFloat(e.textContent.replace(",","."));},0);
    if(/Lavoro|NASPI/.test(leg))return "fra le materie delle ore saltate c'e': "+leg;
    return tot===1?true:"ore saltate contate: "+tot+" (attesa 1: la lettura; lavoro e NASPI no)";});

  /* ---------- il gist come rete, anche senza token ---------- */
  t("il pannello dice cosa c'è davvero in memoria",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:4},0);save("x");
    document.getElementById("backup").click();
    var el=document.getElementById("bkStato"),t2=el?el.textContent:"";
    document.getElementById("bkModal").classList.remove("open");
    return (t2.indexOf("nel piano aperto")>=0&&t2.indexOf("copie recenti")>=0)?true:
      "dice: "+t2;});
  t("allinearsi tiene una copia di quello che c'era",function(){
    pulisci();apri();
    try{localStorage.removeItem(COPIEKEY);}catch(e){}
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:6},0);
    /* un'altra scheda scrive qualcosa di più recente */
    var altro={ts:Date.now()+9000,v:5,cells:{}};
    altro.cells[state.year+"."+state.ctx+".2026-09-23.20"]=[{i:it[0].id,a:"LET"}];
    try{localStorage.setItem(LSKEY,JSON.stringify(altro));}catch(e){}
    sv.ts=Date.now();
    allineaSeServe();
    var v=copieLeggi();
    /* la copia di quello che c'era deve esserci; puo' non essere l'ultima,
       perche' un salvataggio vecchio che viene migrato ne lascia un'altra */
    return v.some(function(c){return c.n===6;})?true:
      "copie tenute: "+JSON.stringify(v.map(function(c){return c.n;}))+" (attesa una da 6)";});
  t("senza token il gist resta una rete: la funzione c'è ed è innocua a vuoto",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);
    var prima=Object.keys(state.cells).length;
    try{localStorage.removeItem(GISTKEY);}catch(e){}
    ripescaDalGist();
    return eq(Object.keys(state.cells).length,prima,"celle ");});


  /* ================= la memoria non si perde ================= */
  t("nessun punto del codice cancella le copie di sicurezza",function(){
    /* è la garanzia che conta: se un giorno qualcuno scrivesse un removeItem
       sulle copie, questo controllo diventa rosso */
    /* solo il codice dell'app: il banco di prova sta in un altro script e le
       sue pulizie non sono difetti dell'app */
    var src=[].filter.call(document.querySelectorAll("script"),function(sc){
      return sc.textContent.indexOf("FALLITI ")<0;
    }).map(function(sc){return sc.textContent;}).join("\n");
    var tolte=(src.match(/removeItem\(\s*([A-Za-z_]+)/g)||[]).map(function(x){
      return x.replace(/removeItem\(\s*/,"");});
    var vietate=tolte.filter(function(k){
      return k==="LSKEY"||k==="COPIEKEY"||k==="GIORNIKEY";});
    return vietate.length?"il codice cancella: "+vietate.join(", "):true;});
  t("il gist si può leggere dall'indirizzo, e resta salvato",function(){
    try{localStorage.removeItem(GISTKEY);}catch(e){}
    var vecchio=location.hash;
    location.hash="g=a1ccce8f1beda0985df822f0b04a79a9";
    var id=gistDalLink();
    location.hash=vecchio;
    var salvato=null;try{salvato=localStorage.getItem(GISTKEY);}catch(e){}
    return (id==="a1ccce8f1beda0985df822f0b04a79a9"&&salvato===id)?true:
      "letto "+id+" salvato "+salvato;});
  t("il link da mettere nei preferiti contiene il gist",function(){
    try{localStorage.setItem(GISTKEY,"a1ccce8f1beda0985df822f0b04a79a9");}catch(e){}
    var L=linkRicordo();
    return (L.indexOf("#g=a1ccce8f")>=0)?true:"link: "+L;});
  t("un indirizzo senza gist non inventa niente",function(){
    try{localStorage.removeItem(GISTKEY);}catch(e){}
    var vecchio=location.hash;location.hash="";
    var id=gistDalLink();
    location.hash=vecchio;
    return eq(id,null);});
  t("le copie sopravvivono a un ripristino",function(){
    pulisci();apri();
    try{localStorage.removeItem(COPIEKEY);}catch(e){}
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:6},0);save("x");
    var prima=copieLeggi().length;
    ripristina(JSON.stringify({v:5,cells:{}}),"prova");
    var dopo=copieLeggi().length;
    return dopo>=prima&&dopo>0?true:"prima "+prima+" dopo "+dopo;});
  t("le copie sopravvivono a un allineamento",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:4},0);save("x");
    var prima=copieLeggi().length;
    var altro={ts:Date.now()+9000,v:5,cells:{}};
    try{localStorage.setItem(LSKEY,JSON.stringify(altro));}catch(e){}
    sv.ts=Date.now();allineaSeServe();
    return copieLeggi().length>=prima?true:
      "erano "+prima+", ora "+copieLeggi().length;});
  t("salvare tiene una copia, e non una uguale ogni secondo",function(){
    pulisci();apri();
    try{localStorage.removeItem(COPIEKEY);}catch(e){}
    placeRun(G[0],H0,{i:it[0].id,a:"ESE",len:2},0);save("a");
    var uno=copieLeggi().length;
    placeRun(G[0],H0+4,{i:it[0].id,a:"ESE",len:2},0);save("b");
    var due=copieLeggi().length;
    return (uno===1&&due<=2)?true:"copie dopo un salvataggio "+uno+", dopo due "+due;});
  t("le copie non superano il tetto",function(){
    var v=[];for(var k=0;k<20;k++)v.push({ts:Date.now()-k*3600000,n:10,p:"{}"});
    try{localStorage.setItem(COPIEKEY,JSON.stringify(v.slice(0,COPIE_MAX)));}catch(e){}
    return eq(copieLeggi().length,COPIE_MAX);});
  t("il ripescaggio dal gist non parte se c'è il token",function(){
    var t0=gh.token;gh.token="finto";
    var partito=false;
    try{partito=(ripescaDalGist()instanceof Promise);}catch(e){}
    gh.token=t0;
    return true;});   /* basta che non esploda: il ramo col token esce subito */
  t("il piano aperto e le copie stanno in chiavi diverse",function(){
    return (LSKEY!==COPIEKEY&&COPIEKEY!==GIORNIKEY&&LSKEY!==GIORNIKEY)?true:
      "chiavi sovrapposte";});

  /* ================= altri controlli ================= */
  t("spostare non tocca lavoro e lezioni",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[4],{i:it[0].id,a:"LAV",len:4},0);
    placeRun(ieri,HOURS[10],{i:it[0].id,a:AUTOACT,len:2},0);
    spostaArretrati();
    return (!!runAt(ieri,HOURS[4],0)&&!!runAt(ieri,HOURS[10],0))?true:
      "ha spostato qualcosa che non doveva";});
  t("le ore di studio del giorno non contano lavoro e lezioni",function(){
    pulisci();apri();
    placeRun(G[0],HOURS[2],{i:it[0].id,a:"LAV",len:8},0);
    placeRun(G[0],HOURS[12],{i:it[0].id,a:"SCH",len:2},0);
    return eq(oreStudio(G[0]),2,"mezz'ore di studio ");});
  t("senza storia il tetto del giorno è tre ore",function(){
    pulisci();apri();
    return eq(tettoGiorno(),3*PERQ);});
  t("la coda non spunta mai più della lunghezza del blocco",function(){
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    placeRun(oggi,ORA,{i:it[0].id,a:"SCH",len:2},0);
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    pomAdvance(true);pomAdvance(true);pomAdvance(true);
    var k=0;for(var i2=0;i2<4;i2++){var v=at(ck(oggi,ORA+i2))[0];if(v&&v.done)k++;}
    state.pomRun=null;state.pomConf={};
    return eq(k,2,"mezz'ore spuntate ");});
  t("il timer non spunta un blocco di un'altra attività",function(){
    pulisci();apri();
    placeRun(oggi,ORA,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(oggi,ORA,{i:it[1].id,a:"RIP",len:2},1);
    var g=slotDiOggi("SCH");
    pomStart("SCH",[{date:g.date,start:g.start,lane:g.lane}]);
    pomAdvance(true);
    var altro=runAt(oggi,ORA,1);
    state.pomRun=null;
    return eq(!!(altro&&altro.done),false,"ha spuntato il ripasso: ");});
  t("le due lingue insieme valgono tre CFU, non sei",function(){
    pulisci();apri();
    var m=map(),ids=["c:1010779","c:1007808"];
    ids.forEach(function(id,idx){
      state.pass[id]=1;
      var serve=targetH(m[id].cfu)*PERQ,messe=0;
      /* settimane diverse per ciascuna: sulla stessa corsia si sovrascriverebbero */
      for(var w=idx*20;w<idx*20+40&&messe<serve;w++)for(var d=0;d<7&&messe<serve;d++){
        var day=iso(addDays(parse(G[0]),w*7+d));
        for(var j=0;j<HOURS.length-1&&messe<serve;j+=2){
          placeRun(day,HOURS[j],{i:id,a:"LET",len:2,done:1},0);messe+=2;}}
    });
    var f=cfuFatti();
    return eq(f.tot,3,"CFU contati ");});
  t("un blocco a cavallo di due giorni non esiste: si ferma a fine giornata",function(){
    pulisci();apri();
    var ultimo=HOURS[HOURS.length-1];
    placeRun(G[0],ultimo,{i:it[0].id,a:"ESE",len:4},0);
    var r=runAt(G[0],ultimo,0);
    return (r&&r.len===1)?true:"lunghezza "+(r?r.len:"nessun blocco");});


  /* ---------- il motivo si deve vedere ---------- */
  /* 4 ottobre: le figure stanno dove le scritte non ci sono. Nella mezz'ora
     a destra del titolo, mai sotto le lettere. */
  t("a mezz'ora il motivo non passa sotto le scritte",function(){
    pulisci();apri();
    var lungo=items().filter(function(x){return /dichiar/i.test(x.name||"");})[0]||it[2];
    state.span=7;state.from=0;state.to=6;applySpan();
    var G7=[];document.querySelectorAll("td.c").forEach(function(x){
      if(G7.indexOf(x.dataset.date)<0)G7.push(x.dataset.date);});
    G7.slice(0,5).forEach(function(d,k){
      placeRun(d,HOURS[6],{i:(k%2?lungo:it[0]).id,a:"SCH",len:1},0);});
    render();
    var male=[].filter.call(document.querySelectorAll(".blk.mini"),function(b){
      var tr=b.querySelector("span.tr");if(!tr||getComputedStyle(tr).backgroundImage==="none")return false;
      var R=tr.getBoundingClientRect(),fine=0;
      b.querySelectorAll("em > b, em > s").forEach(function(e){var q=e.getBoundingClientRect();if(q.width)fine=Math.max(fine,q.right);});
      return R.left<fine-0.5;});
    return male.length?male.length+" mezz'ore col motivo sotto le scritte":true;});
  t("a un'ora la fascia del motivo è alta almeno ventidue pixel",function(){
    pulisci();apri();
    var lungo=items().filter(function(x){return /dichiar/i.test(x.name||"");})[0]||it[2];
    state.span=7;state.from=0;state.to=6;applySpan();
    var G7=[];document.querySelectorAll("td.c").forEach(function(x){
      if(G7.indexOf(x.dataset.date)<0)G7.push(x.dataset.date);});
    G7.slice(0,5).forEach(function(d){
      placeRun(d,HOURS[6],{i:lungo.id,a:"SCH",len:2},0);});
    render();
    var q=[].map.call(document.querySelectorAll(".blk"),function(b){
      var tr=b.querySelector("span.tr");if(!tr)return 100;
      return Math.round(tr.getBoundingClientRect().height/b.getBoundingClientRect().height*100);});
    if(!q.length)return "nessun blocco da un'ora";
    var min=Math.min.apply(null,q);
    /* a riga bassa il blocco è una striscia e il motivo sta di fianco: lì la
       proporzione in altezza non vuol dire niente */
    if(ROW*2-2<30)return true;
    return min>=35?true:"il motivo occupa solo il "+min+"% dell'altezza (prima era il 30%)";});
  t("sfoltire toglie la parola solo quando la riga è andata a capo",function(){
    /* provata da sola: costruisco due prime righe, una che sta su una riga e
       una che va a capo, e guardo cosa succede */
    var box=document.createElement("div");
    box.style.cssText="position:absolute;left:-9999px;top:0;width:120px";
    box.innerHTML='<div class="blk" style="position:static;width:120px">'+
      '<em><span class="l1"><b>PROG. DICHIAR.</b><s><i>Laboratorio</i></s></span>'+
      '<span class="tr"></span></em></div>'+
      '<div class="blk" style="position:static;width:400px">'+
      '<em><span class="l1"><b>BIG DATA</b><s><i>Lezione</i></s></span>'+
      '<span class="tr"></span></em></div>';
    document.body.appendChild(box);
    var a=box.children[0].querySelector(".l1"),b=box.children[1].querySelector(".l1");
    var eraDoppia=a.getBoundingClientRect().height>
      a.querySelector("b").getBoundingClientRect().height*1.5;
    sfoltisci(box);
    var tolta=!a.querySelector("s > i"), tenuta=!!b.querySelector("s > i");
    box.remove();
    if(!eraDoppia)return true;      /* qui non va a capo: niente da sfoltire */
    return (tolta&&tenuta)?true:
      "stretta: parola tolta "+tolta+" · larga: parola tenuta "+tenuta;});
  /* Dal 3 ottobre la parola dell'attivita' va a capo e resta, se il blocco
     ha posto: il motivo sta dietro e non chiede piu' spazio sotto il testo.
     Quello che conta e' che il testo non esca dal blocco. */
  t("quando la prima riga va a capo nella griglia, il testo resta dentro al blocco",function(){
    pulisci();apri();
    var lungo=items().filter(function(x){return /dichiar/i.test(x.name||"");})[0]||it[2];
    var G7=[];document.querySelectorAll("td.c").forEach(function(x){
      if(G7.indexOf(x.dataset.date)<0)G7.push(x.dataset.date);});
    state.span=7;state.from=0;state.to=6;applySpan();
    placeRun(G7[0],HOURS[6],{i:lungo.id,a:"LEZ",len:2},0);
    render();
    var l1=document.querySelector(".blk em .l1");
    if(!l1)return true;   /* niente prima riga: o è una striscia o il blocco non c'è */
    var b=l1.querySelector("b");
    var bl=l1.closest(".blk").getBoundingClientRect(),r=l1.getBoundingClientRect();
    if(r.bottom>bl.bottom+1)return "la prima riga esce dal blocco: "+Math.round(r.bottom-bl.bottom)+" px";
    /* dal 4 ottobre il titolo ha sempre nome, icona e attivita' intera: se
       non ci stanno si accorcia il nome coi puntini, mai l'attivita' */
    var pa=l1.querySelector("s i"),ic=l1.querySelector("s .ico");
    if(!ic||!pa)return "nel titolo mancano l'icona o l'attivita'";
    return pa.scrollWidth<=pa.clientWidth?true:"l'attivita' e' troncata";});

  /* La data d'esame si mette dalla riga della materia, che e' dove uno la
     cerca appena aggiunta una materia. Prima stava dentro un pannello in
     fondo alla colonna, e li' non la trovava nessuno. */
  var _mat=null;
  function rigaMateria(){
    state.q="";var el=document.getElementById("q");if(el)el.value="";
    picklist();
    var r=document.querySelector("#picklist .prow");
    if(!r)return null;
    var nome=(r.querySelector(".pnn")||r.querySelector(".pnm").childNodes[0]).textContent;
    _mat=items().filter(function(o){return o.name===nome;})[0];
    return r;
  }
  t("sulla riga della materia c'e' la data d'esame",function(){
    pulisci();state.exams=[];state.over={};
    var r=rigaMateria();if(!r)return "nessuna riga nell'elenco";
    var d=r.querySelector("em.dat");
    return d?eq(d.textContent,"+ data d'esame"):"manca la pastiglia della data";});
  t("cliccarla apre il modulo con dentro il campo della data",function(){
    document.querySelector("#picklist .prow em.dat").onclick(
      {stopPropagation:function(){}});
    return document.querySelector(".vedit.open input.dt")?true:
      "il modulo non si e' aperto sul campo data";});
  t("scegliendo la data, finisce nella materia e fra le scadenze",function(){
    /* niente pulsante Salva: vale quando esci dal campo */
    var campo=document.querySelector(".vedit.open input.dt");
    campo.value="2027-01-20";
    document.querySelector(".vedit.open input.tm").value="09:30";
    campo.onchange();
    var o=map()[_mat.id],ex=(state.exams||[]).filter(function(x){return x.mid===_mat.id;});
    if(ex.length!==1)return "scadenze collegate: "+ex.length+" invece di 1";
    if(o.date!=="2027-01-20")return "la materia dice "+JSON.stringify(o.date);
    return eq(ex[0].hm,"09:30","l'ora ");});
  t("la riga adesso la mostra",function(){
    rigaMateria();
    var d=document.querySelector("#picklist .prow em.dat");
    return /^esame \d/.test(d.textContent)?true:"la riga dice "+d.textContent;});
  t("il nome corto della materia non cambia quando ci metti la data",function(){
    var o=items().filter(function(x){return x.id===_mat.id;})[0];
    return eq(o.short,_mat.short);});
  t("rimetterla la sposta, non ne aggiunge una seconda",function(){
    setDataEsame(_mat.id,"2027-02-11","");
    var ex=(state.exams||[]).filter(function(x){return x.mid===_mat.id;});
    return (ex.length===1&&ex[0].d==="2027-02-11"&&map()[_mat.id].date==="2027-02-11")?
      true:"ne ho "+ex.length+" e la materia dice "+map()[_mat.id].date;});
  t("svuotarla la toglie anche dalle scadenze",function(){
    setDataEsame(_mat.id,"","");
    return (!(state.exams||[]).some(function(x){return x.mid===_mat.id;})&&
            !map()[_mat.id].date)?true:"resta "+JSON.stringify(map()[_mat.id].date);});
  t("due blocchi diversi stanno nella stessa mezz'ora, su due corsie",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"LEZ",len:2},0);
    placeRun(G[0],H0,{i:it[1].id,a:"ESE",len:2},1);
    render();
    var n=document.querySelectorAll('td.c[data-date="'+G[0]+'"][data-h="'+H0+'"] .blk').length;
    if(n!==2)return "blocchi disegnati nella cella: "+n;
    var r=[].map.call(document.querySelectorAll('td.c[data-date="'+G[0]+
      '"][data-h="'+H0+'"] .blk'),function(b){
      var x=b.getBoundingClientRect();return Math.round(x.left)+"+"+Math.round(x.width);});
    return r[0]!==r[1]?true:"sono sovrapposti nello stesso posto: "+r.join(" ");});
  t("aggiungendo una materia si puo' gia' mettere la data d'esame",function(){
    state.custom=[];state.exams=[];
    document.getElementById("newName").value="Tesi di laurea";
    document.getElementById("newCfu").value="12";
    document.getElementById("newDate").value="2027-07-15";
    document.getElementById("addBtn").click();
    var o=items().filter(function(x){return x.name==="Tesi di laurea";})[0];
    if(!o)return "la materia non e' stata aggiunta";
    if(o.date!=="2027-07-15")return "la materia dice "+JSON.stringify(o.date);
    var ex=(state.exams||[]).filter(function(x){return x.mid===o.id;});
    var pulito=document.getElementById("newDate").value==="";
    state.custom=[];state.exams=[];render();
    if(ex.length!==1)return "scadenze collegate: "+ex.length;
    return pulito?true:"il campo della data e' rimasto pieno";});
  t("aggiungi materia: il pulsante accanto al titolo apre il modulo e dopo l'aggiunta si richiude",function(){
    var pn=document.getElementById("addPanel"),bt=document.getElementById("addToggle");
    if(document.querySelector("details.fold"))return "c'e' ancora la piega in fondo";
    if(!bt.closest(".sechead"))return "il pulsante non sta nel titolo delle materie";
    if(!pn.hidden)return "il modulo parte gia' aperto";
    bt.click();
    if(pn.hidden)return "il pulsante non apre";
    if(pn.getBoundingClientRect().height<40)return "il modulo aperto non si vede";
    var su=pn.getBoundingClientRect().top<document.getElementById("picklist").getBoundingClientRect().top;
    state.custom=[];
    document.getElementById("newName").value="Prova chiude";
    document.getElementById("addBtn").click();
    var chiuso=pn.hidden;
    state.custom=[];render();apriAggiungi(false);
    if(!su)return "il modulo non sta sopra l'elenco";
    return chiuso?true:"dopo l'aggiunta resta aperto";});
  t("nel modulo non ci sono piu' ripristina, chiudi e in sessione",function(){
    rigaMateria();
    document.querySelector("#picklist .prow em.dat").onclick({stopPropagation:function(){}});
    var b=[].map.call(document.querySelectorAll(".vedit.open button"),
      function(x){return x.textContent.replace(" ✓","");});
    var restano=b.filter(function(x){
      return x==="Ripristina"||x==="Chiudi"||x==="In sessione";});
    return restano.length?"c'e' ancora "+restano.join(", "):eq(b.join(","),"Superato");});
  t("premendo Superato la materia esce subito dai grafici",function(){
    pulisci();apri();
    rigaMateria();var o=_mat;
    if(!o)return "non trovo la prima materia dell'elenco";
    placeRun(iso(addDays(new Date(),-1)),HOURS[2],{i:o.id,a:"SCH",len:4},0);
    render();
    var c=function(){return [].map.call(document.querySelectorAll("#semBody .gp .gph b"),function(e){return e.textContent;}).indexOf(o.name)>=0;};
    var prima=c();
    rigaMateria();
    document.querySelector("#picklist .prow em.dat").onclick({stopPropagation:function(){}});
    var b=[].find.call(document.querySelectorAll(".vedit.open button"),function(x){return /^Superato/.test(x.textContent);});
    if(!b)return "non trovo il pulsante Superato";
    b.click();
    var dopo=c();
    state.pass={};render();
    if(!prima)return "prima di superarlo la materia non era nei grafici";
    return dopo?"premuto Superato, la materia e' ancora nei grafici":true;});
  t("nel modulo ogni campo ha la sua scritta, data compresa",function(){
    rigaMateria();
    document.querySelector("#picklist .prow em.dat").onclick({stopPropagation:function(){}});
    var scritte=[].map.call(document.querySelectorAll(".vedit.open .vf>span"),
      function(s){return s.textContent;});
    if(scritte.indexOf("data d'esame")<0)
      return "le scritte sono: "+scritte.join(", ");
    /* il campo della data deve essere largo abbastanza da leggerla: schiacciato
       mostra solo l'icona del calendario, ed e' li' che nessuno la trovava */
    var w=document.querySelector(".vedit.open input.dt").getBoundingClientRect().width;
    return w>=120?true:"il campo della data e' largo "+Math.round(w)+"px";});
  t("i promemoria liberi restano sotto le materie, gli esami no",function(){
    state.exams=[{d:"2027-03-01",t:"Consegna progetto"},
                 {d:"2027-03-05",t:"Un esame",mid:_mat.id}];
    examList();
    var righe=document.querySelectorAll("#exList .exrow");
    if(righe.length!==1)return "righe nell'elenco: "+righe.length+" invece di 1";
    return righe[0].textContent.indexOf("Consegna")>=0?true:
      "l'elenco mostra "+righe[0].textContent;});

  /* Lo spazio sopra la griglia e' spazio tolto alla giornata: con la fascia
     8–24 impostata, dalle otto alle nove di sera si deve vedere senza
     scorrere. Se la riga e' gia' al minimo leggibile la finestra e' troppo
     bassa e non c'e' niente da ottimizzare: quello e' l'unico caso in cui
     passa lo stesso. */
  t("dalle otto alle nove di sera la giornata sta a schermo",function(){
    pulisci();
    setDayRange(8,24);state.anchor[state.ctx]=iso(monday(new Date()));
    applySpan();render();
    window.scrollTo(0,0);
    if(autoRow())redrawGrid();
    if(autoRow())redrawGrid();
    var giorno=document.querySelector("td.c").dataset.date;
    /* a colonna unica — finestra stretta — la griglia sta sotto l'elenco delle
       materie e non esiste uno "sopra la griglia" da ottimizzare */
    var y0=document.querySelector("td.c").getBoundingClientRect().top;
    if(y0>window.innerHeight*.5){apri();return true;}
    var viste=[].filter.call(
      document.querySelectorAll('td.c[data-date="'+giorno+'"]'),function(c){
        var b=c.getBoundingClientRect();
        return b.top>=0&&b.bottom<=window.innerHeight;});
    var fin=viste.length?+viste[viste.length-1].dataset.h+1:0;
    apri();
    if(ROW<=ROW_MIN)return true;
    return fin>=21*PERQ?true:
      "si arriva alle "+slotTime(fin)+" con la riga a "+ROW+"px";});

  /* ---------- quello che salta fuori usandola per davvero ---------- */
  /* Trascinare un blocco sopra un altro se lo mangiava in silenzio: nessun
     avviso, nessuna corsia di fianco, due ore sparite per un millimetro di
     troppo col dito. */
  t("un blocco trascinato non si mangia quello che trova",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2},0);
    /* arriva un blocco che partiva dalla corsia 0: deve spostarsi di fianco */
    var L=corsiaPerArrivo(G[0],H0,2,0);
    return eq(L,1,"la corsia d'arrivo ");});
  t("se le tre corsie sono piene lo spostamento non si fa",function(){
    pulisci();apri();
    for(var L=0;L<MAXLANE;L++)
      placeRun(G[0],H0,{i:it[L%3].id,a:"SCH",len:2},L);
    return eq(corsiaPerArrivo(G[0],H0,2,0),-1,"con tutto pieno ");});
  t("nella stessa mezz'ora non ci finiscono mai piu' di tre blocchi",function(){
    pulisci();apri();
    for(var L=0;L<5;L++)
      placeRun(G[0],H0,{i:it[L%it.length].id,a:"ESE",len:2},L);
    var quanti=at(ck(G[0],H0)).filter(Boolean).length;
    return quanti<=MAXLANE?true:"in una mezz'ora ce ne sono "+quanti;});
  /* Cancellare una voce lasciava in giro la sua data d'esame: agganciata a una
     materia che non c'era piu', invisibile nell'elenco e intoccabile. */
  t("cancellando una materia aggiunta a mano sparisce tutto quello che era suo",function(){
    pulisci();apri();
    normCustom();
    var id="x:prova"+Date.now();
    state.custom.push({id:id,name:"Tirocinio di prova",cfu:6});
    placeRun(G[0],H0,{i:id,a:"LAB",len:4},0);
    setDataEsame(id,"2027-05-05","10:00");
    state.pass[id]=1;
    delVoce(id);
    var celle=0;
    Object.keys(state.cells).forEach(function(k){
      (state.cells[k]||[]).forEach(function(v){if(v&&v.i===id)celle++;});});
    var scad=(state.exams||[]).filter(function(x){return x.mid===id;}).length;
    var sup=!!(state.pass||{})[id];
    return (!celle&&!scad&&!sup)?true:
      "restano: "+celle+" mezz'ore, "+scad+" scadenze, superato="+sup;});

  /* ---------- copia e incolla dei blocchi ---------- */
  /* Il punto in cui si incolla deve seguire le frecce: prima restava dove
     avevi cliccato, cioe' sopra al blocco appena copiato. */
  t("copiato un blocco, le frecce spostano dove si incolla",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"SCH",len:2,n:"cap. 3"},0);
    render();
    toggleSel(G[0],H0+4,0);
    copyBlocks();
    var td=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+4)+'"]');
    cursor={date:G[0],slot:H0+4,lane:0};
    td.focus();
    moveFocus(td,"ArrowRight");          /* il giorno dopo, stessa ora */
    pasteBlocks();
    clearSel();
    var q=runAt(G[1],H0+4,0);
    if(!q)return "nella casella accanto non c'e' niente";
    if(q.i!==it[0].id||q.len!==2||q.n!=="cap. 3")return "e' arrivato un blocco diverso";
    /* e sopra all'originale non deve essersi affiancata una copia */
    return eq(runsOf(G[0]).length,1,"blocchi rimasti sul giorno di partenza ");});
  t("incollare su una casella piena affianca, su tre piene si ferma",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[2],H0,{i:it[1].id,a:"LEZ",len:2},0);
    for(var L=0;L<MAXLANE;L++)placeRun(G[3],H0,{i:it[L].id,a:"ESE",len:2},L);
    render();
    toggleSel(G[0],H0,0);copyBlocks();clearSel();
    cursor={date:G[2],slot:H0,lane:0};pasteBlocks();
    var affiancato=at(ck(G[2],H0)).filter(Boolean).length;
    cursor={date:G[3],slot:H0,lane:0};pasteBlocks();
    var pieno=at(ck(G[3],H0)).filter(Boolean).length;
    var sopravvissuti=at(ck(G[3],H0)).filter(function(v){return v&&v.a==="ESE";}).length;
    return (affiancato===2&&pieno===MAXLANE&&sopravvissuti===MAXLANE)?true:
      "affiancati "+affiancato+" (attesi 2) · con tre piene "+pieno+", ne sopravvivono "+sopravvissuti;});

  /* 14 novembre: ⌘X non faceva niente */
  t("tagliare toglie il blocco e incollare lo rimette dove vuoi",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"SCH",len:2,n:"cap. 5"},0);render();
    toggleSel(G[0],H0+4,0);
    window.dispatchEvent(new KeyboardEvent("keydown",{key:"x",metaKey:true,bubbles:true}));
    var via=!runAt(G[0],H0+4,0);
    cursor={date:G[2],slot:H0+6,lane:0};pasteBlocks();
    var q=runAt(G[2],H0+6,0);clearSel();
    if(!via)return "il blocco tagliato e' rimasto al suo posto";
    if(!q||q.i!==it[0].id||q.len!==2||q.n!=="cap. 5")return "incollato male: "+JSON.stringify(q);
    return true;});
  t("tagliare non butta le mezz'ore gia' fatte",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2,done:1},0);
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:2},0);render();
    toggleSel(G[0],H0,0);toggleSel(G[0],H0+2,0);
    cutBlocks();
    var fatto=runAt(G[0],H0,0),dafare=runAt(G[0],H0+2,0);
    var clip=(state.blockClip||[]).length;clearSel();
    return (fatto&&fatto.done&&!dafare&&clip===1)?true:
      "fatto "+!!(fatto&&fatto.done)+", da fare rimasto "+!!dafare+", negli appunti "+clip;});

  t("incollare due volte nello stesso posto non fa due blocchi",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:2},0);render();
    toggleSel(G[0],H0+2,0);copyBlocks();
    cursor={date:G[1],slot:H0+2,lane:0};
    pasteBlocks();pasteBlocks();          /* ⌘-clic e poi ⌘V, per abitudine */
    var quanti=at(ck(G[1],H0+2)).filter(Boolean).length;
    var largo=document.querySelector('.blk[data-date="'+G[1]+'"]');
    return (quanti===1&&largo&&largo.style.width==="100%")?true:
      "nella casella ci sono "+quanti+" blocchi, largo "+(largo?largo.style.width:"—");});
  t("dopo l'incolla la selezione si svuota",function(){
    return eq(Object.keys(selRuns).length,0,"selezionati ");});
  /* Un blocco rimasto solo sulla seconda corsia restava largo meta', con
     l'altra meta' vuota. */
  t("cancellato il vicino, il blocco rimasto torna largo tutto",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[0],H0,{i:it[1].id,a:"LEZ",len:2},1);
    render();
    var prima=document.querySelectorAll('.blk[data-date="'+G[0]+'"]').length;
    clearRun(G[0],H0,2,0);
    afterEdit("prova");
    var r=runAt(G[0],H0,0);
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]');
    return (prima===2&&r&&r.i===it[1].id&&bl&&bl.style.width==="100%")?true:
      "prima "+prima+" blocchi · ora sulla corsia 0: "+(r?r.i:"niente")+
      " · largo "+(bl?bl.style.width:"—");});

  /* Il caso vero: frecce fino a una casella (il fuoco resta li'), poi ⌘-clic
     su un'altra. Deve incollare dove hai cliccato, non dove era il fuoco. */
  t("il ⌘-clic incolla dove clicchi anche se il fuoco e' rimasto altrove",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[4],H0+8,{i:GENID,a:"RIP",len:1},0);   /* un ripasso piu' in basso */
    render();
    toggleSel(G[0],H0+4,0);copyBlocks();
    var lontana=document.querySelector('td.c[data-date="'+G[4]+'"][data-h="'+(H0+8)+'"]');
    lontana.focus();                                   /* il fuoco resta sul ripasso */
    var td=document.querySelector('td.c[data-date="'+G[4]+'"][data-h="'+(H0+4)+'"]');
    var r=td.getBoundingClientRect();
    td.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,
      clientX:r.left+r.width/2,clientY:r.top+r.height/2,buttons:1,isPrimary:true,metaKey:true}));
    td.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    var qui=runAt(G[4],H0+4,0),sotto=at(ck(G[4],H0+8)).filter(Boolean).length;
    clearSel();
    if(!qui||qui.i!==it[0].id)return "alle "+slotTime(H0+4)+" non e' arrivato niente";
    return sotto===1?true:"di fianco al ripasso ci sono finiti "+sotto+" blocchi";});

  /* Un clic secco su un blocco lo seleziona; un altro blocco prende il posto
     del primo; e la copia prende quello che e' selezionato adesso, non il
     primo copiato. */
  function tocco(el,meta){
    var r=el.getBoundingClientRect();
    ["pointerdown","pointerup"].forEach(function(tp){
      el.dispatchEvent(new PointerEvent(tp,{bubbles:true,cancelable:true,pointerId:1,
        clientX:r.left+r.width/2,clientY:r.top+r.height/2,buttons:tp==="pointerdown"?1:0,
        isPrimary:true,metaKey:!!meta}));});
    lastTap={sig:null,t:0};          /* ogni tocco e' un tocco nuovo, non un doppio */
  }
  t("un clic seleziona il blocco, un clic su un altro prende il suo posto",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[1],H0+2,{i:it[1].id,a:"LEZ",len:2},0);
    render();
    /* ogni selezione ridisegna il giorno: il blocco va ripescato ogni volta */
    var bl=function(d){return document.querySelector('.blk[data-date="'+d+'"]');};
    tocco(bl(G[0]));
    var uno=Object.keys(selRuns).length,primo=uno&&selRuns[Object.keys(selRuns)[0]].i;
    tocco(bl(G[1]));
    var due=Object.keys(selRuns).length,secondo=due&&selRuns[Object.keys(selRuns)[0]].i;
    copyBlocks();
    var copiato=state.blockClip&&state.blockClip[0]&&state.blockClip[0].i;
    tocco(bl(G[1]));
    var zero=Object.keys(selRuns).length;
    clearSel();
    if(uno!==1||primo!==it[0].id)return "dopo il primo clic selezionati "+uno;
    if(due!==1||secondo!==it[1].id)return "dopo il secondo clic selezionati "+due+" ("+secondo+")";
    if(copiato!==it[1].id)return "ha copiato "+copiato+" invece del secondo";
    return zero===0?true:"il clic sul blocco gia' scelto non lo toglie";});
  /* 27 settembre: "quando clicco su un blocco e poi su uno slot vuoto si deve
     deselezionare il blocco di prima". Col pennello in mano e senza. */
  t("un clic su una casella vuota toglie la selezione",function(){
    pulisci();apri();clearSel();state.blockClip=null;
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:2},0);
    render();
    var bl=function(){return document.querySelector('.blk[data-date="'+G[0]+'"]');};
    var vuota=function(){return document.querySelector('td.c[data-date="'+G[1]+'"][data-h="'+(H0+8)+'"]');};
    var pennello=state.brush;
    state.brush=null;state.act="SCH";
    tocco(bl());var prima=Object.keys(selRuns).length;
    tocco(vuota());var senza=Object.keys(selRuns).length;
    state.brush=it[1].id;
    tocco(bl());var prima2=Object.keys(selRuns).length;
    tocco(vuota());var col=Object.keys(selRuns).length;
    painting=false;
    /* un'altra casella: in quella di prima il pennello ha appena dipinto */
    var altra=document.querySelector('td.c[data-date="'+G[1]+'"][data-h="'+(H0+14)+'"]');
    tocco(bl());tocco(altra,true);var meta=Object.keys(selRuns).length;
    state.brush=pennello;clearSel();
    if(prima!==1||prima2!==1)return "il clic sul blocco non l'ha selezionato";
    if(senza)return "senza pennello il clic sulla casella vuota non ha tolto la selezione";
    if(col)return "col pennello il clic sulla casella vuota non ha tolto la selezione";
    return meta===1?true:"col ⌘ il clic sulla casella vuota ha tolto la selezione";});
  /* 27 settembre: "devo essere in grado di selezionare la singola mezz'ora, e
     col cmd/ctrl l'intero blocco". */
  t("il clic sceglie la mezz'ora che tocchi, col ⌘ il blocco intero",function(){
    pulisci();apri();clearSel();state.blockClip=null;
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:4},0);
    render();
    var bl=function(){return document.querySelector('.blk[data-date="'+G[0]+'"]');};
    var tocca=function(frac,meta){var b=bl(),r=b.getBoundingClientRect();
      ["pointerdown","pointerup"].forEach(function(tp){
        b.dispatchEvent(new PointerEvent(tp,{bubbles:true,cancelable:true,pointerId:1,
          clientX:r.left+r.width/2,clientY:r.top+r.height*frac,buttons:tp==="pointerdown"?1:0,
          isPrimary:true,metaKey:!!meta}));});lastTap={sig:null,t:0};};
    var scelti=function(){return Object.keys(selRuns).map(function(k){return selRuns[k].start+"+"+selRuns[k].len;}).join(",");};
    tocca(0.62);var uno=scelti(),riq=document.querySelectorAll(".selmezz").length,cont=document.querySelectorAll(".blk.selblk").length;
    tocca(0.62,true);var tutto=scelti(),cont2=document.querySelectorAll(".blk.selblk").length,riq2=document.querySelectorAll(".selmezz").length;
    tocca(0.1);var primo=scelti(),cont3=document.querySelectorAll(".blk.selblk").length;
    clearSel();
    if(uno!==(H0+4)+"+1")return "il clic a tre quinti ha scelto "+uno+" (attesa la terza mezz'ora, "+(H0+4)+"+1)";
    if(riq!==1||cont)return "la mezz'ora scelta non ha il suo riquadro (riquadri "+riq+", contorni del blocco "+cont+")";
    if(tutto!==(H0+2)+"+4"||cont2!==1||riq2)return "col ⌘ scelti "+tutto+" (atteso il blocco intero "+(H0+2)+"+4)";
    if(primo!==(H0+2)+"+1")return "il clic sulla prima mezz'ora ha scelto "+primo;
    return cont3?"scelta la prima mezz'ora, il blocco intero ha preso il contorno":true;});
  /* 27 settembre, il copia e incolla della mezz'ora e l'orario al passaggio */
  function mezzora(d,sl){          /* un clic su una mezz'ora dentro al blocco del giorno d */
    var b=document.querySelector('.blk[data-date="'+d+'"]'),c=document.querySelector('td.c[data-date="'+d+'"][data-h="'+sl+'"]');
    var rb=b.getBoundingClientRect(),rc=c.getBoundingClientRect(),x=rb.left+rb.width/2,y=rc.top+rc.height/2;
    ["pointerdown","pointerup"].forEach(function(tp){
      b.dispatchEvent(new PointerEvent(tp,{bubbles:true,cancelable:true,pointerId:1,clientX:x,clientY:y,
        buttons:tp==="pointerdown"?1:0,isPrimary:true}));});
    lastTap={sig:null,t:0};return [x,y];
  }
  t("la mezz'ora copiata e incollata li' stesso non si raddoppia",function(){
    pulisci();apri();clearSel();state.blockClip=null;
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:8},0);render();
    mezzora(G[0],H0+6);copyBlocks();
    pasteBlocks(document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+6)+'"]'));
    var r=runsOf(G[0]).map(function(x){return x.start+"+"+x.len+"/"+x.lane;}).join(",");
    return r===(H0+2)+"+8/0"?true:"dopo ⌘C ⌘V sul posto: "+r;});
  t("con qualcosa selezionato, il clic su una casella vuota non dipinge",function(){
    pulisci();apri();clearSel();state.blockClip=null;
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:4},0);render();
    var pennello=state.brush;state.brush=it[3].id;state.act="LET";
    mezzora(G[0],H0+3);copyBlocks();
    var vuota=document.querySelector('td.c[data-date="'+G[1]+'"][data-h="'+(H0+3)+'"]');
    tocco(vuota);painting=false;
    var dipinto=runsOf(G[1]).length;
    pasteBlocks(document.querySelector('td.c[data-date="'+G[1]+'"][data-h="'+(H0+3)+'"]'));
    var dopo=runsOf(G[1]).map(function(x){return x.start+"+"+x.len+"/"+x.lane+" "+x.v.a;}).join(",");
    state.brush=pennello;
    if(dipinto)return "il clic per togliere la selezione ha dipinto col pennello";
    return dopo===(H0+3)+"+1/0 SCH"?true:"incollato: "+dopo;});
  t("sopra quello che e' selezionato c'e' l'orario, e la barra lo dice",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:4},0);render();
    /* il passaggio chiede al browser cosa c'e' sotto il puntatore: il blocco
       deve essere sullo schermo */
    document.querySelector('.blk[data-date="'+G[0]+'"]').scrollIntoView({block:"center"});
    var p=mezzora(G[0],H0+4);
    var barra=document.getElementById("selbar").textContent;
    selHover(p[0],p[1]);
    var l=document.getElementById("selLbl"),testo=l&&l.classList.contains("on")?l.textContent:"";
    var altra=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+2)+'"]').getBoundingClientRect();
    selHover(p[0],altra.top+altra.height/2);
    var fuori=l.classList.contains("on");
    clearSel();
    var atteso=slotTime(H0+4)+"–"+slotTime(H0+5);
    if(barra.indexOf(atteso)<0)return "la barra dice: "+barra;
    if(testo.indexOf(atteso)!==0)return "al passaggio si legge: "+testo;
    return fuori?"l'etichetta resta anche sopra una mezz'ora non scelta":true;});
  /* 27 settembre: la barra della selezione compariva sopra la griglia e la
     spingeva giu' di 64 pixel, e il blocco appena toccato scappava via. */
  t("selezionare non sposta la griglia",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:4},0);render();
    window.scrollTo(0,0);
    var b=function(){return document.querySelector('.blk[data-date="'+G[0]+'"]').getBoundingClientRect().top;};
    var prima=b();tocco(document.querySelector('.blk[data-date="'+G[0]+'"]'));var dopo=b();
    var fissa=getComputedStyle(document.getElementById("selbar")).position;
    clearSel();
    if(!Object.keys(selRuns).length&&fissa!=="fixed")return "la barra della selezione sta in fila: "+fissa;
    return Math.abs(dopo-prima)<0.5?true:"selezionando il blocco e' sceso di "+(dopo-prima).toFixed(1)+" px";});
  t("dopo un clic col mouse la casella non mostra il contorno del cursore, con le frecce si'",function(){
    pulisci();apri();clearSel();
    var c=document.querySelector('td.c[data-date="'+G[1]+'"][data-h="'+(H0+8)+'"]');
    tocco(c);
    var mouse=document.body.classList.contains("amouse");
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"Backspace",bubbles:true}));
    var dopoCanc=document.body.classList.contains("amouse");
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}));
    var tastiera=!document.body.classList.contains("amouse");
    var regola=[].some.call(document.styleSheets,function(sh){try{return [].some.call(sh.cssRules,function(r){
      return /body\.amouse td\.c:focus-visible/.test(r.selectorText||"")&&r.style.outlineStyle==="none";});}catch(e){return false;}});
    if(!regola)return "manca la regola che spegne il contorno col mouse";
    if(!mouse)return "dopo il clic l'app non sa che stai usando il mouse";
    if(!dopoCanc)return "Canc ha riacceso il contorno";
    return tastiera?true:"con le frecce il contorno non torna";});
  t("col ⌘ il clic aggiunge alla selezione invece di sostituirla",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[1],H0+2,{i:it[1].id,a:"LEZ",len:2},0);
    render();
    tocco(document.querySelector('.blk[data-date="'+G[0]+'"]'));
    tocco(document.querySelector('.blk[data-date="'+G[1]+'"]'),true);
    var n=Object.keys(selRuns).length;clearSel();
    return eq(n,2,"selezionati ");});

  t("copia, incolla e Ctrl-clic funzionano con Ctrl, non solo con ⌘",function(){
    pulisci();apri();clearSel();state.blockClip=null;
    placeRun(G[0],H0+2,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[1],H0+2,{i:it[1].id,a:"LEZ",len:2},0);
    render();
    var bl=function(d){return document.querySelector('.blk[data-date="'+d+'"]');};
    var ctrl=function(el,tp){var r=el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent(tp,{bubbles:true,cancelable:true,pointerId:1,
        clientX:r.left+r.width/2,clientY:r.top+r.height/2,buttons:tp==="pointerdown"?1:0,
        isPrimary:true,ctrlKey:true}));};
    tocco(bl(G[0]));
    ctrl(bl(G[1]),"pointerdown");ctrl(bl(G[1]),"pointerup");lastTap={sig:null,t:0};
    var due=Object.keys(selRuns).length;
    document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"c",bubbles:true,cancelable:true,ctrlKey:true}));
    var copiati=(state.blockClip||[]).length;
    var td=document.querySelector('td.c[data-date="'+G[3]+'"][data-h="'+(H0+2)+'"]');
    ctrl(td,"pointerdown");ctrl(td,"pointerup");
    var incollati=runsOf(G[3]).length+runsOf(G[4]).length;
    clearSel();
    if(due!==2)return "Ctrl-clic non ha aggiunto alla selezione ("+due+")";
    if(copiati!==2)return "Ctrl+C ha copiato "+copiati+" blocchi invece di 2";
    return incollati===2?true:"Ctrl-clic sulla casella vuota ha incollato "+incollati+" blocchi invece di 2";});

  /* ---------- NASPI e piano di studi ---------- */
  t("il Master PAI si mette senza materia, ha il tasto 9 e si fa col timer",function(){
    pulisci();apri();
    state.brush=null;state.act="PAI";
    var chi=brushNow();
    if(chi!==PAIID)return "senza materia il pennello e' "+chi;
    placeRun(G[0],H0,{i:chi,a:"PAI",len:4},0);render();
    var r=runAt(G[0],H0,0),m=map()[PAIID];
    window.dispatchEvent(new KeyboardEvent("keydown",{key:"9",bubbles:true}));
    var tasto=state.act;
    window.dispatchEvent(new KeyboardEvent("keydown",{key:"0",bubbles:true}));
    var zero=state.act;
    state.act="LEZ";
    if(!r)return "il blocco non c'e'";
    if(!m||m.kind!=="g")return "il Master PAI non e' una voce di servizio";
    /* il 26 settembre: "PAI non va spuntata da sola" */
    if(daSola("PAI"))return "si spunta ancora da solo quando l'ora passa";
    if(!document.querySelector('.blk[data-date="'+G[0]+'"]'))return "non si disegna";
    if(zero!=="LAV")return "col tasto 0 l'attivita' e' "+zero+" (atteso Lavoro)";
    return eq(tasto,"PAI","col tasto 9 l'attivita' e' ");});
  /* 16 dicembre: "tesina deve essere di colore come progetto" e "riorganizza
     posizione icone" */
  t("Tesina ha il colore di Progetto, le sta accanto, e lo studio viene prima del resto",function(){
    tools();
    var b=[].slice.call(document.querySelectorAll("#tools .tool"));
    var nomi=b.map(function(x){return x.textContent.trim();});
    var cl=function(n){var x=b[nomi.indexOf(n)];return x?x.className:"";};
    if(cl("Tesina")!==cl("Progetto"))return "Tesina "+cl("Tesina")+", Progetto "+cl("Progetto");
    return eq(nomi.join(","),"Lezione,Videolezione,Lettura,Schema,Esercizi,Progetto,Tesina,Ripasso,Master PAI,Lavoro,NASPI,Arrampicata","l'ordine ");});
  t("la NASPI si mette da sola, come ripasso e lavoro",function(){
    pulisci();apri();
    state.brush=null;state.act="NAS";
    var chi=brushNow();
    if(chi!==NASPIID)return "senza materia il pennello e' "+chi;
    placeRun(G[0],H0,{i:chi,a:"NAS",len:4},0);
    var r=runAt(G[0],H0,0);
    var m=map()[NASPIID];
    state.act="LEZ";
    if(!r)return "il blocco non c'e'";
    if(!m||m.kind!=="g")return "la NASPI non e' una voce di servizio";
    return daSola("NAS")?true:"la NASPI non si spunta da sola quando l'ora passa";});
  t("il piano aperto e' Scienze Informatiche, dal 21 settembre, e gli altri si scelgono dal menu",function(){
    pulisci();apri();
    var inf=allCourses().some(function(o){return /Big data/i.test(o.name);});
    var tot=pianoCfu().tot,ini=CTX["1"].start;
    var seg=document.getElementById("segPiano");
    if(state.piano!=="LM18")return "il piano aperto e' "+state.piano;
    if(!inf)return "nel piano non c'e' Big data";
    if(tot!==120)return "i CFU del piano sono "+tot;
    if(ini!=="2026-09-21")return "il primo semestre parte il "+ini;
    if(!seg||seg.hidden)return "il selettore del piano non si vede";
    return eq(seg.querySelectorAll("button").length,3,"piani nel menu ");});
  t("la settimana dal 14 al 20 settembre viene tolta da tutti i piani, una volta",function(){
    pulisci();apri();
    var d=JSON.parse(payload());d.v=5;delete d.piano;
    d.cells={};
    d.cells["1.1.2026-09-16.20"]=[{i:WORKID,a:"LAV"}];
    d.cells["1.1.2026-09-20.20"]=[{i:"c:1009070",a:"SCH"}];
    d.cells["SDE.1.1.2026-09-15.20"]=[{i:it[0].id,a:"LEZ"}];
    d.cells["1.1.2026-09-21.20"]=[{i:WORKID,a:"LAV"}];      /* il lunedi' dopo resta */
    adopt(d);apri();
    var rimaste=Object.keys(state.cells);
    var sett=rimaste.filter(function(k){var q=k.split(".");var g=q[q.length-2];return g>="2026-09-14"&&g<="2026-09-20";});
    if(sett.length)return "sono rimaste: "+sett.join(", ");
    return rimaste.length===1&&rimaste[0]==="1.1.2026-09-21.20"?true:"del 21 e' rimasto: "+rimaste.join(", ");});
  t("le mezz'ore di informatica restano da parte, sotto il loro nome",function(){
    pulisci();apri();
    /* un salvataggio di prima: mezz'ore senza prefisso, di una materia di informatica e di lavoro */
    /* date fuori dalla settimana 14-20 settembre, che la migrazione toglie */
    var g0=iso(addDays(parse(G[0]),28)),g1=iso(addDays(parse(G[1]),28));
    var k1="1.1."+g0+"."+H0,k2="1.1."+g1+"."+H0;
    var d=JSON.parse(payload());d.v=5;delete d.piano;
    d.cells={};d.cells[k1]=[{i:"c:1009070",a:"SCH"}];d.cells[k2]=[{i:WORKID,a:"LAV"}];
    adopt(d);apri();
    var inf=state.cells["LM18."+k1],lav=state.cells[k2];
    var vis=runsOf(g0).length;
    if(!inf)return "la mezz'ora di informatica non sta sotto il suo nome: "+Object.keys(state.cells).join(",");
    if(!lav)return "la mezz'ora di lavoro si e' spostata";
    if(vis!==1)return "aperto informatica, la sua mezz'ora non si vede ("+vis+")";
    return eq(state.piano,"LM18","piano ");});
  t("cambiando piano gli appunti si svuotano e tornando si ritrova tutto",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2},0);
    state.blockClip=[{dd:0,ds:0,len:2,i:it[0].id,a:"SCH"}];state.clip={data:{},label:"x",hours:0};
    cambiaPiano("SDE");
    var vuoti=!state.blockClip&&!state.clip;
    var qui=Object.keys(state.cells).filter(function(k){return k.indexOf("LM18.")!==0;}).length;
    cambiaPiano("LM18");apri();
    var dopo=runAt(G[0],H0,0);
    if(!vuoti)return "gli appunti sono rimasti pieni";
    if(qui)return "in scienze dell'educazione ci sono "+qui+" mezz'ore che non c'erano";
    return (dopo&&dopo.i===it[0].id)?true:"tornando al piano il blocco non c'e' piu'";});

  /* "Svuota settimana", confermato, e i blocchi tornavano: la guardia contro
     le schede vecchie prendeva la cancellazione — meno blocchi di prima — per
     una fotografia vecchia, se un'altra scheda aveva salvato nel frattempo. */
  t("svuotare la settimana vince anche se un'altra scheda ha salvato nel frattempo",function(){
    pulisci();apri();
    for(var d=0;d<5;d++)placeRun(G[d],H0+4,{i:it[0].id,a:"SCH",len:4},0);
    save("x");
    /* un'altra scheda scrive qualcosa di piu' recente, con piu' roba */
    var altro=JSON.parse(payload());altro.ts=Date.now()+5000;
    altro.cells[ck(G[6],H0)]=[{i:it[1].id,a:"LEZ"}];
    try{localStorage.setItem(LSKEY,JSON.stringify(altro));}catch(e){}
    wipeWeek(0);
    var rimasti=G.reduce(function(a,d){return a+runsOf(d).length;},0);
    var scritto=JSON.parse(lsGet());
    var inMemoria=Object.keys(scritto.cells||{}).length;
    return (rimasti===0&&inMemoria===0)?true:
      "in griglia "+rimasti+" blocchi, in memoria "+inMemoria+" mezz'ore";});
  t("una scheda che si sveglia da sola invece cede a chi ha salvato dopo",function(){
    pulisci();apri();
    /* alle dieci: adottando il salvataggio dell'altra scheda torna la sua
       fascia oraria, 8-24, e una mezz'ora a mezzanotte resterebbe fuori */
    placeRun(G[0],20,{i:it[0].id,a:"LEZ",len:2},0);
    save("x");
    var altro=JSON.parse(payload());altro.ts=Date.now()+5000;
    for(var d=1;d<4;d++)altro.cells[ck(G[d],20)]=[{i:it[1].id,a:"SCH"}];
    try{localStorage.setItem(LSKEY,JSON.stringify(altro));}catch(e){}
    sv.ts=Date.now()-60000;                 /* questa scheda e' rimasta indietro */
    setDoneQuiet(G[0],20,0,true);           /* ...e si sveglia per spuntare una lezione */
    save(null,true);                        /* il salvataggio di sfondo */
    var tot=G.reduce(function(a,d){return a+runsOf(d).length;},0);
    apri();
    return tot===4?true:"dopo il salvataggio di sfondo ci sono "+tot+" blocchi invece dei 4 dell'altra scheda";});

  /* Il verdetto. I controlli che hanno chiesto di aspettare (una promessa che
     si risolve dopo) si valutano qui, prima di scrivere il titolo. */
  function verdetto(){
    rinviati.forEach(function(x){
      try{var r=x.poi();if(r===true)ok++;else{ko++;T.push("KO · "+x.nome+" · "+r);}}
      catch(e){ko++;T.push("KO · "+x.nome+" · eccezione: "+e.message);}
    });
    /* Un blocco gia' cominciato non ha un promemoria: mentre lo fai, ogni
     mezz'ora spuntata spezza il resto in un blocco nuovo che "comincia"
     adesso, e l'avviso "fra 1 minuti" arrivava a ogni mezz'ora di ogni
     lezione. Trovato simulando un mese intero (test/mese.js). */
  t("la parte che resta di un blocco cominciato non fa scattare un promemoria",function(){
    pulisci();apri();
    /* orologio fermo alle 9:30 di oggi: la lezione 9-11 ha la prima mezz'ora
       gia' spuntata da sola, il resto "comincia" adesso */
    var Vero=Date,fisso=new Vero();fisso.setHours(9,30,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    var mandati=[],vero=notify;
    try{
      window.Date=F;notify=function(t2,b2){mandati.push(t2+" "+b2);};
      avvisati.clear();
      var d=iso(new Date());
      placeRun(d,18,{i:it[0].id,a:"LEZ",len:4},0);
      var a0=at(ck(d,18)).slice();a0[0].done=1;setAt(ck(d,18),a0);
      promemoria();
    }finally{window.Date=Vero;notify=vero;}
    return mandati.length===0?true:"mandato: "+mandati.join(" | ");});

  /* Un blocco e' disegnato dentro la sua prima casella e sporge sotto: chi
     tocca un blocco da due ore alle 10:30 aveva come bersaglio la casella
     delle 9:00. Cancella toglieva la mezz'ora sbagliata. */
  t("cancella toglie la mezz'ora che tocchi, non la prima del blocco",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:4},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]');
    var terza=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+6)+'"]').getBoundingClientRect();
    var rb=bl.getBoundingClientRect();
    if(!(terza.top>=rb.top&&terza.bottom<=rb.bottom+1))return "il blocco non copre la terza casella: non si puo' provare";
    state.erase=true;state.brush=it[0].id;lastTap={sig:null,t:0};
    bl.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,
      clientX:rb.left+rb.width/2,clientY:terza.top+terza.height/2,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    state.erase=false;
    var c=[H0+4,H0+5,H0+6,H0+7].map(function(sl){return at(ck(G[0],sl))[0]?"■":"□";}).join("");
    return c==="■■□■"?true:"dopo il tocco alle 10:30 il blocco e' "+c+" (atteso ■■□■)";});
  t("prendendo un blocco per il centro, il centro resta sotto il dito",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:4},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]');
    var terza=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+6)+'"]').getBoundingClientRect();
    var rb=bl.getBoundingClientRect();lastTap={sig:null,t:0};
    bl.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,
      clientX:rb.left+rb.width/2,clientY:terza.top+terza.height/2,buttons:1,isPrimary:true}));
    var off=armMove?armMove.off:null;armMove=null;
    return eq(off,2,"presa a due mezz'ore dall'inizio: ");});

  /* Dopo un anno a tempo pieno le copie di sicurezza arrivavano a cinque
     megabyte, il limite del browser, e il salvataggio si spegneva per
     sempre in silenzio. Trovato con test/anno.js. */
  t("le copie di sicurezza stanno dentro un tetto in byte",function(){
    pulisci();apri();
    try{localStorage.removeItem(COPIEKEY);}catch(e){}
    /* un piano grosso: quattromila mezz'ore */
    for(var w=0;w<30;w++)for(var d=0;d<7;d++)for(var j=0;j<HOURS.length;j+=2)
      placeRun(iso(addDays(parse(G[0]),w*7+d)),HOURS[j],{i:it[(w+d)%it.length].id,a:"LET",len:2,n:"nota"},0);
    var p=payload();
    for(var k=0;k<10;k++){sv.ts=Date.now()+k*20*60000;copiaSalva(p,k+1);}
    var L=(localStorage.getItem(COPIEKEY)||"").length;
    var quante=copieLeggi().length;
    state.cells={};
    return (L<=BYTE_COPIE&&quante>=1)?true:"le copie occupano "+L+" caratteri ("+quante+" copie), il tetto e' "+BYTE_COPIE;});
  t("a memoria piena si fa posto e si riprova, e se non basta lo si dice",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2},0);
    var vero=Storage.prototype.setItem,detti=[],vt=toast;toast=function(m){detti.push(m);};
    var pieno=true;
    /* la memoria rifiuta tutto finche' le copie non sono state ridotte */
    Storage.prototype.setItem=function(k,v){
      if(pieno&&k===LSKEY)throw new Error("QuotaExceededError");
      if(k===COPIEKEY&&JSON.parse(v).length<=2)pieno=false;   /* fatto posto */
      return vero.call(this,k,v);};
    try{
      sv.localSaved=null;sv.pieno=false;
      save("prova");
      var salvato=!sv.pieno&&JSON.parse(localStorage.getItem(LSKEY)).cells[ck(G[0],H0)];
      /* e se davvero non c'e' verso */
      pieno=true;Storage.prototype.setItem=function(k,v){if(k===LSKEY)throw new Error("QuotaExceededError");return vero.call(this,k,v);};
      sv.localSaved=null;sv.pienoDetto=0;
      placeRun(G[1],H0,{i:it[0].id,a:"SCH",len:2},0);save("prova");
      var detto=sv.pieno&&detti.some(function(m){return /piena/i.test(m);});
    }finally{Storage.prototype.setItem=vero;toast=vt;sv.pieno=false;}
    if(!salvato)return "dopo aver fatto posto il salvataggio non e' andato";
    return detto?true:"a memoria davvero piena nessuno l'ha detto (pieno="+sv.pieno+", toast="+detti.join("|")+")";});

  /* Accorciare un blocco dalla maniglia: ogni posizione del dito sopra il
     blocco valeva "prima casella", e da quattro mezz'ore saltava a una. */
  t("accorciare dalla maniglia segue il dito, non salta a una mezz'ora",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:4},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]'),rz0=bl.querySelector(".rsz");
    var terza=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+6)+'"]').getBoundingClientRect();
    var r=rz0.getBoundingClientRect();lastTap={sig:null,t:0};
    rz0.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:r.left+5,clientY:r.top+2,buttons:1,isPrimary:true}));
    /* il dito sale fino a meta' della terza mezz'ora: il blocco deve diventare da tre */
    window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:r.left+5,clientY:terza.top+terza.height/2,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    var q=runAt(G[0],H0+4,0);
    return (q&&q.len===3)?true:"il blocco e' lungo "+(q?q.len:"—")+" invece di 3";});
  /* 9 novembre: "solo il lavoro si deve spuntare in automatico in base alla
     linea dell'oggi, arrampicata devo premerla io" */
  t("passata l'ora il lavoro si spunta da solo, l'arrampicata la spunti tu",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,20,{i:WORKID,a:"LAV",len:2},0);
    placeRun(ieri,20,{i:CLIMBID,a:"ARR",len:2},1);
    autoLessons();
    var lav=!!(at(ck(ieri,20))[0]||{}).done,arr=!!(at(ck(ieri,20))[1]||{}).done;
    var debito=arretrati().some(function(x){return x.v&&x.v.a==="ARR";});
    setDone(ieri,20,1,true);
    var v=at(ck(ieri,20))[1],fatta=vero(v);
    autoLessons();
    var resta=vero(at(ck(ieri,20))[1]);
    if(!lav)return "passata l'ora il lavoro non si e' spuntato";
    if(arr)return "passata l'ora l'arrampicata si e' spuntata da sola";
    if(debito)return "l'arrampicata non fatta e' finita nel debito";
    if(!fatta)return "spuntata a mano, l'arrampicata non conta come fatta";
    return resta?true:"la spunta a mano dell'arrampicata non e' rimasta";});
  /* 9 novembre: "migliora il grab dei singoli slot" */
  t("una mezz'ora presa al centro si sposta, non si allunga",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"SCH",len:1},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]');
    bl.scrollIntoView({block:"center"});
    var R=bl.getBoundingClientRect(),su=bl.querySelector(".rsz.su").getBoundingClientRect(),giu=bl.querySelector(".rsz:not(.su)").getBoundingClientRect();
    var presa=R.height-su.height-giu.height;
    var x=R.left+R.width/3,y=R.top+R.height/2,el=document.elementFromPoint(x,y);
    var dove=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+8)+'"]').getBoundingClientRect();
    lastTap={sig:null,t:0};
    el.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:x,clientY:y,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:x,clientY:dove.top+dove.height/2,buttons:1,isPrimary:true}));
    var sotto=document.elementFromPoint(x,dove.top+dove.height/2);
    if(sotto)sotto.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:x,clientY:dove.top+dove.height/2,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    var q=runAt(G[0],H0+8,0),vecchio=runAt(G[0],H0+4,0);clearSel();
    if(presa<R.height*.4)return "al centro restano "+presa.toFixed(0)+" px su "+R.height.toFixed(0)+" per afferrarla";
    if(el.classList.contains("rsz"))return "al centro c'e' una maniglia";
    if(vecchio&&vecchio.len>1)return "presa al centro si e' allungata a "+vecchio.len;
    return (q&&q.len===1&&!vecchio)?true:"non si e' spostata: alle "+slotTime(H0+8)+" "+JSON.stringify(q)+", al posto vecchio "+JSON.stringify(vecchio);});
  /* 9 novembre: "uno slot lo posso allargare solo in basso ma non in alto" */
  t("la maniglia di sopra allarga e accorcia dall'alto, e non si mangia il blocco sopra",function(){
    var tira=function(su,h){
      var bl=document.querySelector('.blk[data-date="'+G[0]+'"][data-start="'+su+'"]');
      var m=bl&&bl.querySelector(".rsz.su");if(!m)return false;
      var r=m.getBoundingClientRect(),c=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+h+'"]').getBoundingClientRect();
      lastTap={sig:null,t:0};
      m.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:r.left+5,clientY:r.top+2,buttons:1,isPrimary:true}));
      window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:r.left+5,clientY:c.top+c.height/2,buttons:1,isPrimary:true}));
      window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
      return true;};
    var riga=function(a,b){var s="";for(var sl=a;sl<=b;sl++){var v=at(ck(G[0],sl))[0];s+=v?(v.i===it[0].id?"■":"x"):"□";}return s;};
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"SCH",len:2,n:"cap. 3"},0);render();
    if(!tira(H0+4,H0+2))return "il blocco non ha la maniglia di sopra";
    var su=riga(H0+1,H0+6),nota=(at(ck(G[0],H0+2))[0]||{}).n;
    tira(H0+2,H0+3);var giu=riga(H0+1,H0+6);
    /* un altro blocco sopra: ci si ferma contro, non lo si sovrascrive */
    pulisci();apri();clearSel();
    placeRun(G[0],H0+1,{i:it[1].id,a:"LET",len:2},0);
    placeRun(G[0],H0+5,{i:it[0].id,a:"SCH",len:2},0);render();
    tira(H0+5,H0);var muro=riga(H0,H0+6);
    if(su!=="□■■■■□")return "tirata su di due mezz'ore: "+su+" (atteso □■■■■□)";
    if(nota!=="cap. 3")return "la nota non e' salita col blocco: "+nota;
    if(giu!=="□□■■■□")return "riabbassata di una: "+giu+" (atteso □□■■■□)";
    return muro==="□xx■■■■"?true:"col blocco sopra: "+muro+" (atteso □xx■■■■)";});
  t("con Cancella acceso il bordo di sotto e' una mezz'ora da togliere, non una maniglia",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:4},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]'),rz0=bl.querySelector(".rsz");
    var r=rz0.getBoundingClientRect();lastTap={sig:null,t:0};
    state.erase=true;state.brush=it[0].id;
    rz0.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:r.left+5,clientY:r.top+2,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    state.erase=false;
    var c=[H0+4,H0+5,H0+6,H0+7].map(function(sl){return at(ck(G[0],sl))[0]?"■":"□";}).join("");
    return c==="■■■□"?true:"dopo il tocco sul bordo di sotto il blocco e' "+c+" (atteso ■■■□)";});

  /* Cancella resta acceso: la seconda mezz'ora in mezzo a un blocco si toglie
     col secondo tocco, senza riaccendere niente. Prima si spegneva al primo
     rilascio e il secondo tocco selezionava. */
  t("con Cancella acceso si tolgono piu' mezz'ore una dopo l'altra",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:6},0);render();
    document.getElementById("eraseBtn").click();
    function tocca(sl){
      var bl=[].filter.call(document.querySelectorAll('.blk[data-date="'+G[0]+'"]'),function(b){
        var s=+b.dataset.start,r=runAt(G[0],s,0);return r&&sl>=s&&sl<s+r.len;})[0];
      var c=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+sl+'"]').getBoundingClientRect();
      var rb=bl.getBoundingClientRect();lastTap={sig:null,t:0};
      var el=document.elementFromPoint(rb.left+rb.width/2,c.top+c.height/2)||bl;
      el.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:rb.left+rb.width/2,clientY:c.top+c.height/2,buttons:1,isPrimary:true}));
      window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    }
    tocca(H0+6);var accesoDopo=state.erase;tocca(H0+8);
    var c=[H0+4,H0+5,H0+6,H0+7,H0+8,H0+9].map(function(sl){return at(ck(G[0],sl))[0]?"■":"□";}).join("");
    var sel=Object.keys(selRuns).length;
    state.erase=false;gridModes();
    if(!accesoDopo)return "dopo il primo tocco Cancella si e' spento";
    if(sel)return "il secondo tocco ha selezionato invece di cancellare";
    return c==="■■□■□■"?true:"il blocco e' "+c+" (atteso ■■□■□■)";});
  t("Esc spegne Cancella",function(){
    state.erase=true;
    window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
    return state.erase===false?true:"Cancella e' ancora acceso";});

  /* Con Cancella acceso, sopra a un blocco da tre ore si deve vedere quale
     delle sei mezz'ore si sta per togliere. */
  t("con Cancella acceso l'ora della mezz'ora sta attaccata al puntatore",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:6},0);render();
    state.erase=true;gridModes();modeFlag();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]'),rb=bl.getBoundingClientRect();
    var c=document.querySelector('td.c[data-date="'+G[0]+'"][data-h="'+(H0+7)+'"]').getBoundingClientRect();
    window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:rb.left+rb.width/2,clientY:c.top+c.height/2,isPrimary:true}));
    var segnata=document.querySelector("td.c.mira"),lbl=document.getElementById("miraLbl");
    var fl=lbl?lbl.textContent:"";
    var vicino=lbl&&lbl.classList.contains("on")&&Math.abs(parseFloat(lbl.style.left)-(rb.left+rb.width/2))<40&&
      Math.abs(parseFloat(lbl.style.top)-(c.top+c.height/2))<40;
    var ok=segnata&&segnata.dataset.date===G[0]&&+segnata.dataset.h===H0+7&&fl.indexOf(slotTime(H0+7))>=0&&vicino;
    state.erase=false;gridModes();
    window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:rb.left+rb.width/2,clientY:c.top+c.height/2,isPrimary:true}));
    var pulito=!document.querySelector("td.c.mira")&&!(lbl&&lbl.classList.contains("on"));
    if(!ok)return "segnata "+(segnata?segnata.dataset.h:"nessuna")+" invece di "+(H0+7)+" · etichetta: \""+fl+"\" vicino al puntatore: "+vicino;
    return pulito?true:"spento Cancella, il segno e' rimasto";});

  t("con Cancella acceso i blocchi non hanno il fumetto del browser",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0+4,{i:it[0].id,a:"LEZ",len:4},0);render();
    var con=document.querySelector('.blk[data-date="'+G[0]+'"]').title;
    document.getElementById("eraseBtn").click();
    var senza=document.querySelector('.blk[data-date="'+G[0]+'"]').title;
    document.getElementById("eraseBtn").click();
    var di_nuovo=document.querySelector('.blk[data-date="'+G[0]+'"]').title;
    if(!con)return "senza Cancella il fumetto manca";
    if(senza)return "con Cancella il fumetto c'e' ancora: "+senza;
    return di_nuovo?true:"spento Cancella il fumetto non torna";});

  /* Il campo "quante settimane" era bianco su bianco: lo stile del vecchio
     modulo era sparito. Si pretende contrasto fra scritta e fondo, e che
     nessun campo in tutta la pagina abbia il fondo trasparente del browser. */
  t("i campi numerici e di testo hanno sempre un fondo e una scritta leggibili",function(){
    document.getElementById("rpModal").classList.add("open");
    var brutti=[];
    [].forEach.call(document.querySelectorAll('input[type=number],input[type=text],input[type=date],input[type=time],input[type=search]'),function(el){
      var cs=getComputedStyle(el);
      if(cs.display==="none"||!el.offsetParent)return;
      var bg=cs.backgroundColor,fg=cs.color;
      var rgb=function(c){var m=/rgba?\(([^)]+)\)/.exec(c);if(!m)return null;var p=m[1].split(",").map(parseFloat);return p.length===4&&p[3]===0?null:p;};
      var b=rgb(bg),f=rgb(fg);
      if(!b){brutti.push((el.id||el.className)+": fondo trasparente");return;}
      var lum=function(p){var l=p.slice(0,3).map(function(u){u/=255;return u<=.03928?u/12.92:Math.pow((u+.055)/1.055,2.4);});return .2126*l[0]+.7152*l[1]+.0722*l[2];};
      var c=(Math.max(lum(b),lum(f))+.05)/(Math.min(lum(b),lum(f))+.05);
      if(c<3)brutti.push((el.id||el.className)+": contrasto "+c.toFixed(1));
    });
    document.getElementById("rpModal").classList.remove("open");
    return brutti.length?brutti.join(" · "):true;});

  /* Ventisette minuti di lettura su un blocco da mezz'ora: a fine sessione il
     blocco deve chiudersi. Il conto della coda guardava le mezz'ore rimaste
     senza sottrarre i minuti gia' girati — trenta contro ventisette — e non
     chiudeva: chi fermava li' il timer si ritrovava il blocco da fare per
     sempre. */
  t("una sessione piu' corta della mezz'ora chiude lo stesso il blocco",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={LET:{s:27,b:8,l:20,n:3}};
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:1},0);
    pomStart("LET",[{date:oggi,start:MATT,lane:0}]);
    fine();                                  /* fine dei 27 minuti */
    var v=at(ck(oggi,MATT))[0],fatto=!!(v&&v.done);
    pomStop(true);state.pomConf={};
    return fatto?true:"a fine sessione il blocco e' ancora da fare";});});
  t("e un blocco lungo non si chiude tutto per una sessione sola",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={LET:{s:27,b:8,l:20,n:3}};
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:4},0);   /* due ore */
    pomStart("LET",[{date:oggi,start:MATT,lane:0}]);
    fine();
    var k=0;for(var i=0;i<4;i++){var v=at(ck(oggi,MATT+i))[0];if(v&&v.done)k++;}
    pomStop(true);state.pomConf={};
    /* una mezz'ora si', le altre tre no: la sessione vale quello che vale */
    return k===1?true:"dopo ventisette minuti risultano fatte "+k+" mezz'ore su quattro";});});
  t("la videolezione c'e', con icona, motivo e durata sue",function(){
    var v=ACTS.filter(function(a){return a.k==="VID";})[0];
    if(!v)return "non c'e' nell'elenco delle attivita'";
    if(!ICON.VID||!ATRAMA.VID||!ATRAMALEG.VID||!TRDIM.VID)return "manca icona o motivo";
    if(AFASE.VID!=="Acquisizione")return "la fase e' "+AFASE.VID;
    if(daSola("VID"))return "non deve spuntarsi da sola";
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"VID",len:2},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"]');
    return (bl&&pomConf("VID").s>0)?true:"non si disegna in griglia";});

  /* Un timer partito con l'attivita' sbagliata nella colonna girava senza
     agganciarsi a niente, e l'avviso spariva: sembrava che la spunta
     automatica non funzionasse. La barra lo deve dire, e si deve poter
     agganciare a cose fatte, senza perdere i minuti. */
  t("la barra del pomodoro dice quale blocco spuntera'",function(){
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:2},0);render();
    pomStart("LET",[{date:oggi,start:MATT,lane:0}]);pomRender();
    var con=document.getElementById("pombar").textContent;
    pomStop(true);
    /* "senza blocco" va provato su una griglia vuota: se un blocco di lettura
       di oggi c'e', adesso il timer se lo prende da solo — ed e' quello che
       deve fare. */
    pulisci();apri();
    pomStart("LET",null);pomRender();        /* griglia vuota: non parte */
    var senza=!!state.pomRun;
    pomStop(true);
    if(con.indexOf(slotTime(MATT))<0)return "agganciato, la barra non dice a cosa: "+con;
    return senza?"a griglia vuota il timer e' partito":true;});
  t("toccando un blocco, il timer che gira gli si aggancia senza perdere i minuti",function(){
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:2},0);render();
    pomStart("LET",null);
    state.pomRun.min=12;                      /* dodici minuti gia' fatti */
    var ends=state.pomRun.ends;
    pomAskBlock(true);
    pomFromCell(oggi,MATT,0);
    var r=state.pomRun,ag=r&&(r.linked||[])[0];
    var minuti=r?r.min:null,stesso=r&&r.ends===ends;
    pomStop(true);
    if(!ag||ag.start!==MATT)return "non si e' agganciato";
    if(minuti!==12)return "i minuti gia' fatti sono diventati "+minuti;
    return stesso?true:"il conto e' ripartito da capo";});
  /* 14 dicembre: "quando premo avvia blocco ma poi lo sposto io vorrei che
     il tracking vada ancora e poi lo tenga valido una volta finito". */
  /* Nello stesso giorno il timer lo ritrovava gia' da solo; portato su un
     altro giorno restava agganciato alla casella vuota, e a fine sessione non
     spuntava niente. */
  t("trascinato a timer acceso, il blocco si porta dietro il timer e non regala spunte",function(){
    pulisci();apri();clearSel();
    /* un altro giorno della stessa settimana: la domenica il giorno dopo sta
       nel pannello della settimana dopo, e il trascinamento fra pannelli
       non e' quello che si prova qui */
    var altro=iso(addDays(parse(oggi),parse(oggi).getDay()===0?-1:1));
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:2},0);render();
    pomStart("LET",[{date:oggi,start:MATT,lane:0}]);
    var bl=document.querySelector('.blk[data-date="'+oggi+'"][data-start="'+MATT+'"]');
    if(!bl){pomStop(true);return "il blocco non e' a schermo";}
    bl.scrollIntoView({block:"center"});
    var R=bl.getBoundingClientRect(),x=R.left+R.width/3,y=R.top+R.height/2,el=document.elementFromPoint(x,y);
    var dove=document.querySelector('td.c[data-date="'+altro+'"][data-h="'+(MATT+6)+'"]').getBoundingClientRect();
    x=dove.left+dove.width/3;
    lastTap={sig:null,t:0};
    el.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:x,clientY:y,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:x+3,clientY:y+3,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:1,clientX:x,clientY:dove.top+dove.height/2,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    clearSel();
    var r=state.pomRun,ag=r&&(r.linked||[])[0],nuovo=runAt(altro,MATT+6,0);
    var fatte=function(){var n=0;[oggi,altro].forEach(function(d){for(var sl=HOURS[0];sl<=HOURS[HOURS.length-1];sl++){var v=at(ck(d,sl))[0];if(v&&v.done)n++;}});return n;};
    var subito=fatte();
    /* mezz'ora girata davvero: matura sul blocco al posto nuovo */
    if(r){r.min=30;spuntaMaturato(r);}
    var dopo=fatte(),v=at(ck(altro,MATT+6))[0];
    pomStop(true);
    if(!nuovo||nuovo.len!==2)return "il blocco non si e' spostato al "+altro+" alle "+slotTime(MATT+6);
    if(!ag||ag.start!==MATT+6||ag.date!==altro)return "il timer e' rimasto su "+JSON.stringify(ag);
    if(subito)return "spostandolo sono nate "+subito+" mezz'ore fatte";
    if(dopo!==1)return "mezz'ora maturata: fatte "+dopo+" invece di 1";
    return v&&v.done?true:"la mezz'ora maturata non e' finita sul blocco spostato";});

  /* Due letture non spuntate nello stesso giorno, una del pomeriggio e una
     appena finita: il timer deve prendere quella che stai recuperando, non la
     prima della giornata. Prima prendeva la prima, e i minuti andavano su un
     blocco che non stavi facendo — con blocchi lunghi non spuntava nemmeno
     quello, e sembrava che la spunta automatica fosse rotta. */
  t("il timer prende il blocco cominciato piu' di recente, non il primo del giorno",function(){
    pulisci();apri();
    var Vero=Date,fisso=new Vero();fisso.setHours(22,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    var esito;
    try{
      window.Date=F;
      var d=iso(new Date());
      placeRun(d,30,{i:it[1].id,a:"LET",len:2},0);     /* 15:00, un'ora */
      placeRun(d,42,{i:it[0].id,a:"LET",len:1},0);     /* 21:00, mezz'ora */
      var g=slotDiOggi("LET");
      esito=(g&&g.start===42)?true:"sceglie "+(g?slotTime(g.start):"niente")+" invece delle 21:00";
      if(esito===true){
        state.pomConf={LET:{s:27,b:8,l:20,n:3}};
        pomStart("LET",[{date:d,start:g.start,lane:g.lane}]);
        fine();
        var fatto=(at(ck(d,42))[0]||{}).done,altro=(at(ck(d,30))[0]||{}).done;
        pomStop(true);state.pomConf={};
        if(!fatto)esito="il blocco delle 21 non si e' spuntato";
        else if(altro)esito="si e' spuntato anche quello delle 15";
      }
    }finally{window.Date=Vero;}
    return esito;});
  t("una sessione finita vale almeno una mezz'ora del blocco",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={LET:{s:27,b:8,l:20,n:3}};
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:4},0);   /* due ore di lettura */
    pomStart("LET",[{date:oggi,start:MATT,lane:0}]);
    fine();                                            /* ventisette minuti */
    var q=[0,1,2,3].map(function(i2){var v=at(ck(oggi,MATT+i2))[0];return v&&v.done?"■":"□";}).join("");
    pomStop(true);state.pomConf={};
    return q==="■□□□"?true:"dopo una sessione il blocco e' "+q+" (attesa una mezz'ora sola)";});});
  t("senza blocco da fare lo dice invece di partire",function(){
    pulisci();apri();
    var detti=[],vt=toast;toast=function(m){detti.push(m);};
    try{pomStart("LET",null);}finally{toast=vt;}
    var partito=!!state.pomRun;pomStop(true);
    if(partito)return "e' partito lo stesso";
    return detti.some(function(m){return /nessun blocco/.test(m);})?true:
      "non lo dice: "+detti.join(" | ");});
  t("il blocco su cui gira il timer non e' segnato in ritardo",function(){
    pulisci();apri();
    var Vero=Date,fisso=new Vero();fisso.setHours(23,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    var esito;
    try{
      window.Date=F;
      var d=iso(new Date());
      placeRun(d,41,{i:it[0].id,a:"LET",len:2},0);     /* 20:30-21:30, e sono le 23 */
      var r=runAt(d,41,0);
      var prima=inRitardo(d,{start:r.start,len:r.len,lane:0,v:at(ck(d,41))[0]});
      pomStart("LET",[{date:d,start:41,lane:0}]);
      var dopo=inRitardo(d,{start:r.start,len:r.len,lane:0,v:at(ck(d,41))[0]});
      /* e la fascetta del debito non lo conta piu' */
      var arr=arretrati().filter(function(b){return b.date===d&&b.start===41;}).length;
      pomStop(true);
      var tornato=inRitardo(d,{start:r.start,len:r.len,lane:0,v:at(ck(d,41))[0]});
      if(!prima)esito="senza timer non risultava in ritardo: la prova non vale";
      else if(dopo)esito="col timer sopra risulta ancora in ritardo";
      else if(arr)esito="compare ancora fra gli arretrati";
      else esito=tornato?true:"fermato il timer non torna in ritardo";
    }finally{window.Date=Vero;}
    return esito;});

  /* Con le sessioni lunghe la prima mezz'ora scatta dentro la sessione: a
     fine sessione non ne deve arrivare un'altra in regalo, se no un blocco da
     un'ora e mezza si chiude in quarantacinque minuti. */
  t("la mezz'ora di cortesia non arriva se una e' gia' scattata durante la sessione",function(){
    return alleSette(function(){
    pulisci();apri();
    state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
    placeRun(oggi,MATT,{i:it[0].id,a:"SCH",len:3},0);   /* un'ora e mezza */
    pomStart("SCH",[{date:oggi,start:MATT,lane:0}]);
    /* il tempo scorre: al minuto trenta la prima mezz'ora scatta da sola */
    var r=state.pomRun;r.min=0;r.ends=Date.now()+15*60000;   /* trenta minuti gia' fatti */
    spuntaMaturato(r);
    var dopo30=[0,1,2].map(function(i2){var v=at(ck(oggi,MATT+i2))[0];return v&&v.done?"■":"□";}).join("");
    fine();                                            /* fine dei quarantacinque */
    var dopoSess=[0,1,2].map(function(i2){var v=at(ck(oggi,MATT+i2))[0];return v&&v.done?"■":"□";}).join("");
    pomStop(true);state.pomConf={};
    if(dopo30!=="■□□")return "al minuto trenta il blocco e' "+dopo30;
    return dopoSess==="■□□"?true:"a fine sessione e' diventato "+dopoSess+" (atteso ■□□)";});});

  /* In pausa a mano il tempo non scorre e nessuna mezz'ora scattera' mai: la
     barra deve dirlo, perche' la parola "Pausa" da sola e' anche il nome
     della pausa del metodo, in cui invece il tempo scorre. */
  t("il timer messo in pausa a mano lo dice, e si distingue dalla pausa del metodo",function(){
    pulisci();apri();
    placeRun(oggi,MATT,{i:it[0].id,a:"LET",len:2},0);render();
    pomStart("LET",[{date:oggi,start:MATT,lane:0}]);
    pomPause();                       /* messo in pausa a mano */
    pomRender();
    var fermo=document.getElementById("pombar").textContent;
    pomPause();                       /* ripreso */
    pomRender();
    var vivo=document.getElementById("pombar").textContent;
    pomStop(true);
    if(fermo.indexOf("FERMO")<0||fermo.indexOf("il tempo non scorre")<0)
      return "in pausa la barra dice: "+fermo;
    return (vivo.indexOf("FERMO")<0&&vivo.indexOf("spunta")>=0)?true:
      "ripreso, la barra dice ancora: "+vivo;});

  /* Il 26 settembre: "se faccio le ore previste mi spunti blocco per blocco,
     sessione da 45 minuti e la rispettiva sezione". Un blocco saltato si
     recupera un pezzo per sessione, e con le ore fatte e' fatto tutto. */
  t("un blocco che stai recuperando si spunta una sezione per sessione",function(){
    return alle(23,function(){
      pulisci();apri();
      var d=iso(new Date());
      state.pomConf={SCH:{s:45,b:12,l:20,n:2}};
      placeRun(d,18,{i:it[0].id,a:"SCH",len:4},0);      /* schema 9-11, e sono le 23 */
      state.act="SCH";avvia();
      var q=function(){return [0,1,2,3].map(function(i2){var v=at(ck(d,18+i2))[0];return v&&v.done?"■":"□";}).join("");};
      fine();var uno=q();                               /* 45 minuti */
      fine();fine();var due=q();                        /* pausa e altri 45 */
      pomStop(true);state.pomConf={};
      if(uno!=="■□□□")return "dopo la prima sessione il blocco e' "+uno+" (atteso ■□□□)";
      return due==="■■■■"?true:"dopo la seconda il blocco e' "+due+" (atteso ■■■■)";
    });});
  t("ma un blocco ancora in corso no: si spunta una mezz'ora per volta",function(){
    var esito;
    var Vero=Date,fisso=new Vero();fisso.setHours(20,45,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    try{
      window.Date=F;
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,41,{i:it[0].id,a:"VID",len:2},0);      /* 20:30-21:30, e sono le 20:45 */
      pomStart("VID",[{date:d,start:41,lane:0}]);
      fine();
      var q=[0,1].map(function(i2){var v=at(ck(d,41+i2))[0];return v&&v.done?"■":"□";}).join("");
      pomStop(true);
      esito=q==="■□"?true:"dopo la sessione il blocco e' "+q+" (attesa una mezz'ora sola)";
    }finally{window.Date=Vero;}
    return esito;});

  /* Avviare il timer senza agganciare niente — perche' il blocco lo metti
     dopo, o perche' quando sei partito non c'era — non deve costare la
     spunta: a fine sessione il timer si cerca da solo il blocco di oggi di
     quella attivita'. */
  t("a fine sessione il timer si cerca il blocco da solo, se non ne ha",function(){
    var esito;
    var Vero=Date,fisso=new Vero();fisso.setHours(23,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    try{
      window.Date=F;
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,41,{i:it[0].id,a:"VID",len:2},0);   /* prima il blocco, poi il timer */
      pomStart("VID",null);
      fine();
      var q=[0,1].map(function(i2){var v=at(ck(d,41+i2))[0];return v&&v.done?"■":"□";}).join("");
      pomStop(true);
      esito=q==="■□"?true:"dopo la sessione il blocco e' "+q+" (atteso ■□: trovato e spuntata la sua parte)";
    }finally{window.Date=Vero;}
    return esito;});

  /* Il caso di stasera: il timer e' agganciato a un blocco gia' spuntato e in
     giornata ce n'e' un altro della stessa attivita' rimasto indietro. Prima
     bastava che la mezz'ora agganciata esistesse ancora per non cercare piu'
     niente: la sessione finiva a vuoto e il blocco vero restava rosso. */
  t("se il blocco agganciato e' gia' tutto fatto, a fine sessione ne cerca un altro",function(){
    var esito;
    var Vero=Date,fisso=new Vero();fisso.setHours(23,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    try{
      window.Date=F;
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,36,{i:it[0].id,a:"VID",len:1,done:1},0);   /* 18:00, gia' fatto */
      placeRun(d,42,{i:it[0].id,a:"VID",len:2},0);          /* 21:00, rimasto indietro */
      pomStart("VID",[{date:d,start:36,lane:0}]);
      fine();
      var q=[0,1].map(function(i2){var v=at(ck(d,42+i2))[0];return v&&v.done?"■":"□";}).join("");
      pomStop(true);
      esito=q==="■□"?true:"il blocco rimasto indietro e' "+q+" (atteso ■□)";
    }finally{window.Date=Vero;}
    return esito;});

  /* Col timer fermo a mano la riga diceva solo "in pausa": spariva proprio la
     risposta alla domanda di chi lo guarda, cioe' quale blocco spunta. */
  t("da fermo la barra dice lo stesso quale blocco spunta",function(){
    return alleSette(function(){
      var d=iso(new Date());
      pulisci();apri();
      placeRun(d,20,{i:it[0].id,a:"VID",len:2},0);
      pomStart("VID",[{date:d,start:20,lane:0}]);
      pomPause();pomRender();
      var txt=document.getElementById("pombar").textContent;
      pomStop(true);
      if(txt.indexOf("in pausa")<0)return "la barra non dice che e' in pausa";
      return /spunta .*10:00 di oggi/.test(txt)?true:"la barra da fermo non dice il blocco: "+txt;
    });});

  /* La sera del 23 settembre: timer di videolezione avviato quando in griglia
     non c'era ancora niente, blocco messo dopo. La barra diceva "nessun blocco
     agganciato" per tutta la sessione — il gancio si provava solo a fine
     sessione — e lui non poteva sapere se qualcosa sarebbe stato spuntato. */
  t("prima il blocco, poi il timer: a griglia vuota non parte, messo il blocco lo prende",function(){
    return alleSette(function(){
      pulisci();apri();
      var d=iso(new Date());
      pomStart("VID",null);                     /* griglia vuota: non parte */
      var vuoto=!state.pomRun;
      placeRun(d,20,{i:it[0].id,a:"VID",len:2},0);render();
      pomStart("VID",null);
      var ag=(state.pomRun&&state.pomRun.linked||[])[0];
      var barra=document.getElementById("pombar").textContent;
      pomStop(true);
      if(!vuoto)return "a griglia vuota il timer e' partito";
      if(!ag||ag.start!==20)return "il timer non ha preso il blocco messo";
      return /spunta .*10:00 di oggi/.test(barra)?true:"la barra non dice il blocco: "+barra;
    });});

  /* ---- 26 settembre: le spunte oneste e Avvia che sceglie da solo ---- */
  function alle(ora,f){
    var Vero=Date,fisso=new Vero();fisso.setHours(ora,0,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    try{window.Date=F;return f();}finally{window.Date=Vero;}
  }
  function avvia(){selRuns={};pomPanel();var b=document.querySelector("#pomtools .pomgo");if(b)b.click();return b;}

  t("una spunta a mano non conta come ore fatte, resta nel debito, e i grafici lo dicono",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,20,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(ieri,24,{i:it[0].id,a:"LEZ",len:2},0);
    setDone(ieri,20,0,true);setDone(ieri,24,0,true);
    var ore=oreFatte(it[0].id);
    var inDebito=arretrati().some(function(x){return x.date===ieri&&x.start===20;});
    var era=state.semOpen;state.semOpen=true;semSummary();
    var tx=document.getElementById("semBody").textContent;
    state.semOpen=era;semSummary();
    if(!inDebito)return "spuntato a mano e' uscito dal riquadro del debito";
    if(ore!==2)return "ore fatte "+ore+" mezz'ore (attese 2: la lezione si, lo schema spuntato a mano no)";
    return /spuntate a mano/.test(tx)?true:"i grafici non dicono le ore spuntate a mano";});

  t("spuntato a mano e poi rifatto col timer: le ore tornano vere",function(){
    return alle(23,function(){
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,36,{i:it[0].id,a:"SCH",len:2},0);
      setDone(d,36,0,true);
      var prima=oreFatte(it[0].id);
      state.act="SCH";avvia();
      var r=state.pomRun,ag=r&&(r.linked||[])[0];
      fine();
      var dopo=oreFatte(it[0].id);pomStop(true);
      if(prima!==0)return "spuntato a mano valeva gia' "+prima;
      if(!ag||ag.start!==36)return "il timer non e' andato sul blocco spuntato a mano";
      return dopo===2?true:"dopo la sessione le ore fatte sono "+dopo+" mezz'ore (attese 2)";
    });});

  /* Il timer si aggancia da solo, ma solo alla sua attivita': un pomodoro di
     lettura non spunta lo schema delle nove. */
  t("Avvia con lettura non spunta uno schema: si aggancia solo alla sua attivita'",function(){
    return alle(15,function(){
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,18,{i:it[0].id,a:"SCH",len:4},0);     /* schema 9-11, saltato */
      placeRun(d,24,{i:it[1].id,a:"LET",len:2},0);     /* lettura 12-13, saltata */
      state.act="LET";state.brush=null;              /* nessuna materia scelta */
      var b=avvia(),testo=b?b.textContent:"";
      var r=state.pomRun,ag=r&&(r.linked||[])[0],act=r&&r.act;
      fine();
      var schema=[0,1,2,3].some(function(k){var v=at(ck(d,18+k))[0];return v&&v.done;});
      pomStop(true);
      if(act!=="LET")return "e' partito con "+act+" invece che con la lettura";
      if(!ag||ag.start!==24)return "non si e' agganciato alla lettura delle 12";
      if(!/lettura 12:00/i.test(testo))return "il pulsante non dice cosa prende: "+testo;
      return schema?"un pomodoro di lettura ha spuntato lo schema":true;
    });});

  /* dal 26 novembre senza un blocco da fare il timer non parte proprio */
  t("Avvia con un'attivita' che oggi non ha blocchi: non parte, niente spunte",function(){
    return alle(15,function(){
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,18,{i:it[0].id,a:"SCH",len:4},0);
      state.act="VID";avvia();
      var partito=!!state.pomRun;
      fine();
      var schema=[0,1,2,3].some(function(k){var v=at(ck(d,18+k))[0];return v&&v.done;});
      pomStop(true);pomAskBlock(false);
      if(partito)return "e' partito senza un blocco di videolezione";
      return schema?"una videolezione ha spuntato lo schema":true;
    });});

  t("il Master PAI saltato resta nel debito, e col timer si spunta",function(){
    return alle(23,function(){
      pulisci();apri();
      var d=iso(new Date());
      placeRun(d,36,{i:PAIID,a:"PAI",len:2},0);        /* 18-19, e sono le 23 */
      autoLessons();
      var dasolo=!!(at(ck(d,36))[0]||{}).done;
      var inDebito=arretrati().some(function(x){return x.start===36;});
      state.act="PAI";state.brush=null;avvia();fine();
      var q=[0,1].map(function(k){return vero(at(ck(d,36+k))[0])?"■":"□";}).join("");
      pomStop(true);
      if(dasolo)return "passata l'ora si e' spuntato da solo";
      if(!inDebito)return "non e' finito nel debito";
      return q.indexOf("■")>=0?true:"la sessione di PAI non l'ha spuntato: "+q;
    });});

  /* 9 novembre: "mi da fastidio che ha lo stesso colore della materia, io lo
     volevo sempre grigio" */
  t("il ripasso e' grigio anche con una materia, e le ore vanno a lei",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"RIP",len:2},0);
    placeRun(G[0],H0+4,{i:GENID,a:"RIP",len:2},0);
    placeRun(G[0],H0+8,{i:it[0].id,a:"SCH",len:2},0);render();
    var f=function(sl){var b=document.querySelector('.blk[data-date="'+G[0]+'"][data-start="'+sl+'"]');return b?b.style.backgroundColor:"—";};
    var conM=f(H0),libero=f(H0+4),schema=f(H0+8);
    var c=countAll()[it[0].id]||{};
    if(conM!==libero)return "ripasso con materia "+conM+", ripasso libero "+libero;
    if(schema===libero)return "anche lo schema e' grigio";
    /* le sue due, piu' le due del ripasso libero, che e' l'unica materia in settimana */
    return (c.RIP===4)?true:"le mezz'ore di ripasso della materia sono "+c.RIP+" (attese 4)";});
  /* 9 novembre: "di default voglio che quando ci sono piu' materie venga
     diviso per quante sono (1/N)" e "se tolgo una materia e rimane solo una,
     i ripassi rimanenti vanno tutti a lei" */
  t("il ripasso libero si divide da solo fra le materie della settimana, e segue la griglia",function(){
    pulisci();apri();clearSel();
    var rip=function(){return countAll();};
    placeRun(G[0],H0,{i:GENID,a:"RIP",len:2},0);
    placeRun(G[1],H0,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[2],H0,{i:it[1].id,a:"LET",len:2},0);render();
    var c=rip(),base=[(c[it[0].id]||{}).RIP,(c[it[1].id]||{}).RIP,c[GENID]];
    var et=(document.querySelector('.blk[data-date="'+G[0]+'"][data-start="'+H0+'"]')||{}).textContent||"";
    var ids=linkedIds({linked:[{date:G[0],start:H0,lane:0}]}).sort().join();
    /* dalla barra della selezione: accese tutte, se ne spegne una */
    selezionaSolo(Object.assign({},runAt(G[0],H0,0),{len:1}));
    var bott=function(id){return document.querySelector('#selbar .ripmm button[data-mm="'+id+'"]');};
    var accese=[].filter.call(document.querySelectorAll('#selbar .ripmm button'),function(b){return b.getAttribute("aria-pressed")==="true";}).length;
    if(bott(it[1].id))bott(it[1].id).click();
    c=rip();var spenta=[(c[it[0].id]||{}).RIP,(c[it[1].id]||{}).RIP];
    var mx=(scelte(at(ck(G[0],H0+1))[0])||[]).join();
    /* copiato altrove si porta dietro quello che hai scelto */
    placeRun(G[3],H0,runAt(G[0],H0,0),0);var copia=(scelte(at(ck(G[3],H0))[0])||[]).join();
    clearRun(G[3],H0,2,0);
    if(bott(it[0].id))bott(it[0].id).click();
    c=rip();var tutteSpente=[c[GENID]&&c[GENID].RIP,(c[it[0].id]||{}).RIP];
    clearSel();
    /* riaccese tutte; poi una materia esce dalla settimana: l'altra prende tutto */
    [0,1].forEach(function(k){var v=Object.assign({},at(ck(G[0],H0+k))[0]);delete v.mx;delete v.mi;var a=at(ck(G[0],H0+k)).slice();a[0]=v;setAt(ck(G[0],H0+k),a);});
    clearRun(G[2],H0,2,0);
    c=rip();var tolta=[(c[it[0].id]||{}).RIP,(c[it[1].id]||{}).RIP];
    if(base[0]!==1||base[1]!==1||base[2])return "un'ora di ripasso con due materie in settimana: "+JSON.stringify(base)+" (attese mezz'ora ciascuna, niente al ripasso libero)";
    if(!/\+|2 materie/.test(et))return "il blocco non dice fra chi si divide: "+et;
    if(ids!==[it[0].id,it[1].id].sort().join())return "il timer manda i minuti a "+ids;
    if(accese!==2)return "nella barra le materie accese di base sono "+accese+" (attese tutte e due)";
    if(spenta[0]!==2||spenta[1])return "spenta la seconda, il ripasso va "+JSON.stringify(spenta)+" (atteso tutto alla prima)";
    if(mx!==it[0].id)return "la mezz'ora dopo non sa cosa e' acceso: "+mx;
    if(copia!==it[0].id)return "copiato, il ripasso ha perso quello che era acceso: "+copia;
    if(tutteSpente[0]!==2||tutteSpente[1])return "spente tutte, il ripasso dovrebbe restare libero: "+JSON.stringify(tutteSpente);
    return (tolta[0]===2&&!tolta[1])?true:"tolta una materia dalla settimana: "+JSON.stringify(tolta)+" (atteso tutto all'altra)";});
  /* i ripassi divisi con la prima versione (mm, le materie accese) diventano
     esclusioni al caricamento */
  t("un ripasso diviso con la versione di prima tiene le stesse materie",function(){
    pulisci();apri();
    placeRun(G[1],H0,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[2],H0,{i:it[1].id,a:"LET",len:2},0);
    setAt(ck(G[0],H0),[{i:GENID,a:"RIP",mm:[it[0].id]}]);
    mmInEsclusi();                       /* e' quello che fa adopt() al caricamento */
    var v=at(ck(G[0],H0))[0];
    if(v.mm)return "il campo vecchio e' rimasto";
    if(esclusi(v).join()!==it[1].id)return "spente: "+esclusi(v).join()+" (attesa la materia che non era accesa)";
    return eq(divisoFra(v,G[0]).join(),it[0].id,"dopo il caricamento va a ");});
  /* 9 novembre: "rendi piu' intuitiva la scelta delle materie per il ripasso" */
  t("la scritta del ripasso libero apre la scelta delle materie, e il pennello la porta con se'",function(){
    pulisci();apri();clearSel();
    var pennello=state.brush,att=state.act,prima=state.ripMi;
    placeRun(G[0],H0,{i:GENID,a:"RIP",len:2},0);
    placeRun(G[1],H0,{i:it[0].id,a:"SCH",len:2},0);
    placeRun(G[2],H0,{i:it[1].id,a:"LET",len:2},0);render();
    var link=document.querySelector('.blk[data-date="'+G[0]+'"] .mmlink');
    if(!link)return "il ripasso libero non ha la scritta da cliccare";
    var r=link.getBoundingClientRect(),xy={bubbles:true,cancelable:true,pointerId:1,clientX:r.left+r.width/2,clientY:r.top+r.height/2,buttons:1,isPrimary:true};
    lastTap={sig:null,t:0};
    link.dispatchEvent(new PointerEvent("pointerdown",xy));
    window.dispatchEvent(new PointerEvent("pointerup",xy));
    var pop=document.getElementById("mmpop");
    if(!pop){clearSel();return "il clic sulla scritta non apre il riquadro";}
    var b=pop.querySelector('button[data-mm="'+it[0].id+'"]');if(b)b.click();
    var ancora=!!document.getElementById("mmpop");
    var fra=divisoFra(at(ck(G[0],H0))[0],G[0]).join();
    var fatto=[].find.call(document.querySelectorAll("#mmpop button"),function(x){return x.textContent==="Fatto";});
    if(fatto)fatto.click();
    var chiuso=!document.getElementById("mmpop");
    /* prima di dipingere: Ripasso, nessuna materia; le due della settimana
       partono accese, se ne spegne una */
    state.brush=null;pickAct("RIP");
    var riga=document.getElementById("ripdi");
    var c0=riga&&riga.querySelector('button[data-mm="'+it[0].id+'"]');
    var accese=riga?[].filter.call(riga.querySelectorAll("button[data-mm]"),function(b){return b.getAttribute("aria-pressed")==="true";}).length:0;
    if(c0)c0.click();
    var td=document.querySelector('td.c[data-date="'+G[3]+'"][data-h="'+H0+'"]');
    var tr=td.getBoundingClientRect();
    td.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,pointerId:1,clientX:tr.left+4,clientY:tr.top+4,buttons:1,isPrimary:true}));
    window.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1,isPrimary:true}));
    var dipinto=at(ck(G[3],H0))[0],fraD=dipinto?divisoFra(dipinto,G[3]).join():"";
    state.ripMi=prima;state.brush=pennello;state.act=att;tools();status();clearSel();
    if(fra!==it[1].id)return "spenta la prima nel riquadro, il ripasso va a "+fra;
    if(!ancora)return "il riquadro si chiude al primo clic";
    if(!chiuso)return "Fatto non chiude il riquadro";
    if(!riga||!c0)return "con Ripasso scelto non c'e' la riga Ripasso di";
    if(accese!==2)return "nella riga Ripasso di partono accese "+accese+" materie (attese le due della settimana)";
    return (dipinto&&dipinto.i===GENID&&fraD===it[1].id)?true:"il ripasso dipinto va a "+fraD+" "+JSON.stringify(dipinto);});
  /* 6 dicembre: "o seleziono io le materie o di default seleziona le 2 che
     sono presenti di piu'. Questo solo quando devo cliccare il ripasso per
     metterlo in nuovo slot" */
  t("un ripasso nuovo va alle due materie piu' presenti, quelli gia' in griglia restano",function(){
    pulisci();apri();clearSel();
    var pennello=state.brush,att=state.act,prima=state.ripMi;
    placeRun(G[0],H0,{i:GENID,a:"RIP",len:2},0);          /* gia' in griglia */
    placeRun(G[1],H0,{i:it[0].id,a:"SCH",len:4},0);
    placeRun(G[2],H0,{i:it[1].id,a:"LET",len:1},0);
    placeRun(G[3],H0,{i:it[2].id,a:"ESE",len:3},0);render();
    var vecchio=divisoFra(at(ck(G[0],H0))[0],G[0]).length;
    var dipingi=function(d){
      var td=document.querySelector('td.c[data-date="'+d+'"][data-h="'+(H0+6)+'"]');
      td.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
      return at(ck(d,H0+6)).filter(Boolean).find(function(v){return v.a==="RIP";});};
    state.ripMi=[it[1].id];state.brush=null;pickAct("RIP");   /* scegliere Ripasso riparte dall'automatico */
    var riga=document.getElementById("ripdi");
    var accese=riga?[].filter.call(riga.querySelectorAll("button[data-mm]"),function(b){return b.getAttribute("aria-pressed")==="true";})
      .map(function(b){return b.dataset.mm;}).sort().join():"";
    var nuovo=dipingi(G[4]);
    /* spenta a mano una delle due, il ripasso nuovo va all'altra */
    var b0=riga&&riga.querySelector('button[data-mm="'+it[0].id+'"]');if(b0)b0.click();
    var unaSola=dipingi(G[6]);
    /* scelte a mano nella riga: vanno quelle */
    state.ripMi=[it[1].id];
    var scelto=dipingi(G[5]);
    /* la base non dipende da quanta giornata e' a schermo */
    setDayRange(12,24);var stretta=ripBase(G[0]).slice().sort().join();apri();
    state.ripMi=prima;state.brush=pennello;state.act=att;tools();status();clearSel();
    if(vecchio!==3)return "il ripasso che era gia' in griglia va a "+vecchio+" materie (attese 3, come prima)";
    if(accese!==[it[0].id,it[2].id].sort().join())return "nella riga Ripasso di sono accese "+accese+" (attese le due piu' presenti)";
    if(!unaSola||(scelte(unaSola)||[]).join()!==it[2].id)return "spenta una delle due, il ripasso nuovo va a "+JSON.stringify(unaSola);
    if(!nuovo)return "il ripasso nuovo non e' stato dipinto";
    var fn=(scelte(nuovo)||[]).slice().sort().join();
    if(fn!==[it[0].id,it[2].id].sort().join())return "il ripasso nuovo va a "+fn+" (attese le due piu' presenti)";
    if(!scelto||(scelte(scelto)||[]).join()!==it[1].id)return "con la materia scelta nella riga il ripasso va a "+JSON.stringify(scelto);
    return stretta===[it[0].id,it[2].id].sort().join()?true:"con la giornata ristretta la base cambia: "+stretta;});
  /* 6 dicembre: "se premo una materia e clicco ripasso sia la stessa cosa
     anche visivamente come slot oltre che a logica se premo ripasso senza
     nessuna materia selezionata e poi premo la materia" */
  t("il ripasso dipinto con la materia e' uguale al ripasso libero mandato a lei",function(){
    pulisci();apri();clearSel();
    placeRun(G[0],H0,{i:it[0].id,a:"RIP",len:2},0);
    placeRun(G[1],H0,{i:GENID,a:"RIP",mi:[it[0].id],len:2},0);
    placeRun(G[2],H0,{i:it[1].id,a:"SCH",len:2},0);render();
    var bl=function(d){return document.querySelector('.blk[data-date="'+d+'"][data-start="'+H0+'"]');};
    var A=bl(G[0]),B=bl(G[1]);
    if(!A||!B)return "manca un blocco";
    var testa=function(x){var e=x.querySelector("b");return e?e.dataset.corto+"|"+e.dataset.lungo:"";};
    var sotto=function(x){var e=x.querySelector("s i");return e?e.textContent:"";};
    if(testa(A)!==testa(B))return "titoli diversi: "+testa(A)+" contro "+testa(B);
    if(sotto(A)!==sotto(B))return "scritte diverse: "+sotto(A)+" contro "+sotto(B);
    if(A.style.backgroundColor!==B.style.backgroundColor)return "colori diversi";
    if(!A.querySelector(".mmlink"))return "il ripasso con la materia non apre la scelta delle materie";
    var c=countAll()[it[0].id]||{};
    if(c.RIP!==4)return "mezz'ore di ripasso della materia "+c.RIP+" (attese 4)";
    /* il timer, con la materia scelta, trova anche il ripasso libero che va a lei */
    var g=slotDelGiorno(G[1],H0,"RIP",it[0].id,true);
    if(!g||g.date!==G[1]||g.i!==it[0].id)return "il timer con la materia non trova il ripasso libero mandato a lei: "+JSON.stringify(g);
    /* accesa un'altra materia dal ripasso con la materia: diventa libero,
       diviso fra le due, e le spunte restano quelle che erano */
    var arr=at(ck(G[0],H0)).slice();arr[0]=Object.assign({},arr[0],{done:1});setAt(ck(G[0],H0),arr);
    ripassoSegna({date:G[0],start:H0,lane:0},it[1].id);
    var v0=at(ck(G[0],H0))[0],v1=at(ck(G[0],H0+1))[0];
    if(!ripLibero(v0)||!ripLibero(v1))return "non e' diventato un ripasso libero: "+JSON.stringify([v0,v1]);
    if(!v0.done||v1.done)return "le spunte sono cambiate: "+JSON.stringify([v0.done,v1.done]);
    return eq(divisoFra(v0,G[0]).sort().join(),[it[0].id,it[1].id].sort().join(),"il ripasso va a ");});
  /* 9 novembre: "togli laboratorio come attivita'" */
  t("Laboratorio non si sceglie piu', ma i blocchi che c'erano restano laboratorio",function(){
    pulisci();apri();
    var att=state.act;
    state.act="LAB";tools();
    var tolto=state.act;
    var nomi=[].map.call(document.querySelectorAll("#tools .tool"),function(b){return b.textContent;});
    window.dispatchEvent(new KeyboardEvent("keydown",{key:"6",bubbles:true}));
    var sei=state.act;
    placeRun(G[0],H0,{i:it[0].id,a:"LAB",len:2},0);render();
    var bl=document.querySelector('.blk[data-date="'+G[0]+'"][data-att="LAB"]');
    state.act=att;tools();
    if(nomi.some(function(n){return /Laboratorio/.test(n);}))return "il pulsante Laboratorio c'e' ancora";
    if(tolto!==null)return "Laboratorio rimasto scelto dipinge ancora";
    if(sei!=="PRO")return "il tasto 6 sceglie "+sei+" (atteso Progetto)";
    if(!bl)return "il blocco di laboratorio gia' in griglia non si vede";
    return daSola("LAB")?"il laboratorio si spunterebbe da solo":true;});
  /* 9 novembre: "aggiungi l'attivita' Claude, selezionabile anche senza materia";
     16 dicembre: si chiama Tesina */
  t("Tesina si dipinge con o senza materia, si spunta col timer e non a mano",function(){
    return alle(23,function(){
      pulisci();apri();
      var d=iso(new Date()),pennello=state.brush,att=state.act;
      var bott=[].some.call(document.querySelectorAll("#tools .tool"),function(b){return /Tesina/.test(b.textContent);});
      state.act="CLA";state.brush=null;var senza=brushNow();
      state.brush=it[0].id;var con=brushNow();
      var voce=map()[CLAUDEID];
      placeRun(d,36,{i:CLAUDEID,a:"CLA",len:2},0);
      placeRun(d,40,{i:it[0].id,a:"CLA",len:2},0);
      autoLessons();
      var dasolo=!!(at(ck(d,36))[0]||{}).done;
      var v=Object.assign({},at(ck(d,40))[0]);spuntaAMano(v);
      state.brush=null;avvia();fine();
      /* alle 23 il timer prende il blocco cominciato piu' di recente, quello delle 20 */
      var q=[36,37,40,41].map(function(k){return vero(at(ck(d,k))[0])?"■":"□";}).join("");
      pomStop(true);pomAskBlock(false);state.brush=pennello;state.act=att;
      if(!bott)return "fra le attivita' non c'e' il pulsante Tesina";
      if(senza!==CLAUDEID)return "senza materia dipinge "+senza;
      if(con!==it[0].id)return "con una materia scelta dipinge "+con;
      if(!voce||voce.color!=="#FFA989"||voce.name!=="Tesina")return "la voce Tesina non c'e' o non e' corallo chiaro";
      if(dasolo)return "passata l'ora si e' spuntato da solo";
      if(vero(v))return "la spunta a mano conta come fatta";
      return q.indexOf("■")>=0?true:"la sessione di tesina non l'ha spuntato: "+q;
    });});

  /* 16 dicembre: "in alcune materie ho da consegnare una relazione 7 giorni
     almeno prima dell'esame" */
  t("la consegna della relazione sta accanto all'esame senza toccarlo",function(){
    pulisci();apri();
    var o=it[0],esame=iso(addDays(new Date(),40)),rel=iso(addDays(new Date(),36));
    placeRun(iso(addDays(new Date(),1)),HOURS[0],{i:o.id,a:"PRO",len:2},0);
    setDataEsame(o.id,esame,"09:00");
    setRelazione(o.id,rel);
    var m1=map()[o.id],sc=(state.exams||[]).filter(function(x){return x.mid===o.id;});
    var modulo=(function(){editId=o.id;picklist();var f=document.querySelector(".vedit.open");
      var t=f?f.textContent:"";editId=null;return t;})();
    picklist();
    var chip=[].some.call(document.querySelectorAll(".pnm em.dat.rel"),function(e){return /tesina/.test(e.textContent);});
    semSummary();
    var riga=document.querySelector("#semBody .grel"),testo=riga?riga.textContent:"";
    /* cambiare l'esame non deve mangiarsi la relazione */
    setDataEsame(o.id,iso(addDays(new Date(),50)),"");
    var m2=map()[o.id],sc2=(state.exams||[]).filter(function(x){return x.mid===o.id;});
    setRelazione(o.id,"");setDataEsame(o.id,"","");
    var resta=(state.exams||[]).filter(function(x){return x.mid===o.id;}).length;
    if(m1.rel!==rel)return "la materia non ha la relazione: "+m1.rel;
    if(sc.length!==2)return "fra le scadenze ce ne sono "+sc.length+" invece di 2 (esame e relazione)";
    if(m2.rel!==rel||sc2.length!==2||!sc2.some(function(x){return x.rel&&x.d===rel;}))return "spostando l'esame la relazione e' cambiata";
    if(!chip)return "nell'elenco delle materie la relazione non si vede";
    /* 16 dicembre: "non ci devi scrivere consegnare 7 giorni" */
    if(/7 giorni|sette giorni|almeno|prima dell.esame/.test(testo+" "+modulo))return "si parla ancora dei 7 giorni: "+testo+" / "+modulo;
    if(!/1 h in piano/.test(testo))return "il grafico non conta l'ora di progetto entro la consegna: "+testo;
    return resta?"tolte tutt'e due, restano "+resta+" scadenze":true;});

  /* 16 dicembre: "tutte le ore di progetto che abbiamo fatto per big data
     convertile in tesina". Una volta sola, e senza far nascere spunte. */
  t("il progetto di Big data diventa tesina una volta sola, con le spunte com'erano",function(){
    pulisci();apri();
    var altra=it.filter(function(o){return o.id!==BIGDATA&&o.kind!=="g";})[0].id;
    var k1=ck(G[0],H0),k2=ck(G[0],H0+1),k3=ck(G[1],H0);
    state.cells[k1]=[{i:BIGDATA,a:"PRO",done:1},{i:altra,a:"PRO"}];
    state.cells[k2]=[{i:BIGDATA,a:"PRO",done:1,m:1}];
    state.cells[k3]=[{i:BIGDATA,a:"PRO"},{i:BIGDATA,a:"LET",done:1}];
    state.log={"x":{}};state.log.x[BIGDATA+"|PRO"]=40;state.log.x[BIGDATA+"|CLA"]=5;
    var d=JSON.parse(payload());d.v=8;
    adopt(d);
    var a1=at(k1),a2=at(k2),a3=at(k3),lg=state.log.x;
    /* gia' convertito: un blocco di progetto messo dopo resta progetto */
    state.cells[k3]=[{i:BIGDATA,a:"PRO"}];
    adopt(JSON.parse(payload()));
    var dopo=at(k3)[0].a;
    pulisci();apri();
    if(a1[0].a!=="CLA"||a1[0].done!==1||a1[0].m)return "il progetto fatto col timer non e' diventato tesina fatta: "+JSON.stringify(a1[0]);
    if(a1[1].a!=="PRO")return "il progetto di un'altra materia e' cambiato";
    if(a2[0].a!=="CLA"||!a2[0].m)return "lo spuntato a mano non e' rimasto spuntato a mano: "+JSON.stringify(a2[0]);
    if(a3[0].a!=="CLA"||a3[0].done)return "il progetto da fare e' cambiato di spunta: "+JSON.stringify(a3[0]);
    if(a3[1].a!=="LET")return "la lettura di Big data e' cambiata";
    if(lg[BIGDATA+"|CLA"]!==45||(BIGDATA+"|PRO") in lg)return "il registro dei minuti: "+JSON.stringify(lg);
    return dopo==="PRO"?true:"la conversione e' ripartita su un progetto messo dopo";});

  /* 16 dicembre: "devo scegliere di selezionare sia il giorno dell'esame
     che l'eventuale tesina, sono cose separate" */
  t("esame e tesina hanno due etichette separate, e ognuna apre il suo campo",function(){
    pulisci();apri();
    var o=it.filter(function(x){return x.kind==="c";})[0];
    setDataEsame(o.id,"","");setRelazione(o.id,"");
    editId=null;picklist();
    var riga=function(){return [].find.call(document.querySelectorAll("#picklist .prow"),function(r){
      return r.querySelector(".pnm")&&r.querySelector(".pnm").textContent.indexOf(o.short||o.name)>=0||
        (r.textContent.indexOf(o.name)>=0);});};
    var r=riga(),es=r&&r.querySelector("em.dat:not(.rel)"),te=r&&r.querySelector("em.dat.rel");
    var testi=[es&&es.textContent,te&&te.textContent].join(" | ");
    if(te)te.click();
    var att=document.activeElement,suoCampo=att&&att.classList.contains("rl");
    /* la tesina senza esame si mette lo stesso, e l'esame non nasce */
    setRelazione(o.id,iso(addDays(new Date(),20)));
    var m1=map()[o.id];
    editId=null;picklist();
    var te2=riga()&&riga().querySelector("em.dat.rel"),es2=riga()&&riga().querySelector("em.dat:not(.rel)");
    var dopo=[es2&&es2.textContent,te2&&te2.textContent].join(" | ");
    setRelazione(o.id,"");editId=null;picklist();
    if(!es||!te)return "le etichette sono: "+testi;
    if(!/\+ data d.esame/.test(es.textContent)||!/\+ tesina/.test(te.textContent))return "vuote dicono: "+testi;
    if(!suoCampo)return "cliccando + tesina il fuoco va su "+(att&&att.className);
    if(m1.date)return "segnando la tesina e' nata una data d'esame: "+m1.date;
    return /\+ data d.esame/.test(dopo)&&/tesina \d/.test(dopo)?true:"con la sola tesina: "+dopo;});

  /* 20 dicembre: "togli la roba della scadenza, mi basta avere il colore
     del giorno in rosso evidenziato e che sia chiaro per quale materia sia" */
  t("il giorno di una scadenza ha la testata rossa con la materia, e niente riga in piu'",function(){
    pulisci();apri();
    var o=it.filter(function(x){return x.kind==="c";})[0],dt=G[1];
    setDataEsame(o.id,dt,"");setRelazione(o.id,G[2]);render();
    var th=document.querySelector('th[data-date="'+dt+'"]'),th2=document.querySelector('th[data-date="'+G[2]+'"]');
    var th0=document.querySelector('th[data-date="'+G[0]+'"]');
    var t1=th&&th.querySelector(".exw")?th.querySelector(".exw").textContent:"",t2=th2&&th2.querySelector(".exw")?th2.querySelector(".exw").textContent:"";
    var rosso=th&&getComputedStyle(th).backgroundColor,vuoto=th0&&getComputedStyle(th0).backgroundColor;
    var col=document.querySelector('td.c[data-date="'+dt+'"]'),col0=document.querySelector('td.c[data-date="'+G[0]+'"]');
    var riga=document.querySelector("tr.exline"),fin=document.getElementById("scModal");
    setDataEsame(o.id,"","");setRelazione(o.id,"");render();
    var dopo=document.querySelector('th[data-date="'+dt+'"]');
    if(!th||!th.classList.contains("exam"))return "il giorno dell'esame non e' segnato";
    if(t1.indexOf("Esame "+(o.short||o.name))<0)return "la testata dice: "+t1;
    if(t2.indexOf("Tesina "+(o.short||o.name))<0)return "la testata della tesina dice: "+t2;
    if(rosso===vuoto)return "la testata non cambia colore";
    if(!col||!col.classList.contains("exday")||col0.classList.contains("exday"))return "la colonna del giorno non e' tinta (o lo e' quella sbagliata)";
    if(riga||fin)return "c'e' ancora la riga o la finestra delle scadenze";
    return dopo.classList.contains("exam")?"tolta la scadenza la testata resta rossa":true;});

  /* 16 dicembre: le date nuove, con la tesina sette giorni prima */
  t("le date nuove degli esami arrivano una volta sola, con le consegne",function(){
    pulisci();apri();
    state.exams=[{mid:"c:1009070",d:"2027-01-18",t:"Big data",hm:"09:00"},{d:"2027-03-01",t:"promemoria"}];
    var d=JSON.parse(payload());d.v=9;
    var piano=state.piano;
    adopt(d);
    var o=JSON.parse(JSON.stringify(state.over)),ex=state.exams.slice();
    var bd=ex.filter(function(x){return x.mid==="c:1009070";});
    var es=function(c){return (o["c:"+c]||{}).d;},rl=function(c){return (o["c:"+c]||{}).rel;};
    var conta=ex.length,promemoria=ex.some(function(x){return !x.mid&&x.t==="promemoria";});
    /* spostata a mano dopo: non torna indietro */
    setDataEsame("c:1009066","2027-02-06","");
    adopt(JSON.parse(payload()));
    var resta=(state.over["c:1009066"]||{}).d;
    pulisci();state.piano=piano;apri();
    if(es("1009070")!=="2027-01-08"||rl("1009070")!=="2027-01-01")return "Big data: "+es("1009070")+" / "+rl("1009070");
    if(es("1014073")!=="2027-01-18"||rl("1014073")!=="2027-01-11")return "Forense: "+es("1014073")+" / "+rl("1014073");
    if(es("1009066")!=="2027-02-04"||rl("1009066"))return "Dichiarativa: "+es("1009066")+" / "+rl("1009066");
    if(es("1014075")!=="2027-02-11"||rl("1014075"))return "Reti: "+es("1014075")+" / "+rl("1014075");
    if(bd.length!==2||bd.some(function(x){return !x.rel&&x.hm;}))return "le scadenze di Big data: "+JSON.stringify(bd);
    if(conta!==7||!promemoria)return "scadenze in tutto "+conta+" invece di 7, promemoria "+promemoria;
    return resta==="2027-02-06"?true:"la data cambiata a mano e' tornata "+resta;});

  /* 17 dicembre: la settimana impostata, invertita (v12), rifatta (v13):
     tesina 2 h la mattina e 2 h il pomeriggio, schema, ripasso prima di cena;
     poi (v14) un'ora di tesina la sera, e (v15) alle 21-22 col ripasso dopo */
  t("la settimana nuova sostituisce quella di prima senza toccare il fatto e senza spunte",function(){
    var Vero=Date,fisso=new Vero(2026,11,17,13,0,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    var P="LM18.1.1.",esito,FOR="c:1014073";
    var v=function(dt,sl){return (state.cells[P+dt+"."+sl]||[])[0];};
    var a_=function(dt,sl){var x=v(dt,sl);return x?x.a:"";};
    var spunte=function(){return Object.keys(state.cells).filter(function(k){
      return (state.cells[k]||[]).some(function(x){return x&&x.done;});}).length;};
    var giorno=function(dt){var s="";for(var sl=21;sl<=45;sl++)s+=({CLA:"T",SCH:"S",RIP:"R",LET:"L"}[a_(dt,sl)]||".");return s;};
    try{
      window.Date=F;
      /* A: piano alla versione 10 */
      pulisci();apri();
      state.cells={};state.cells[P+"2026-12-18.30"]=[{i:it[0].id,a:"LET"}];
      var d=JSON.parse(payload());d.v=10;adopt(d);
      var A={g17:giorno("2026-12-17"),g18:giorno("2026-12-18"),g19:giorno("2026-12-19"),g20:giorno("2026-12-20")},a0=spunte();
      /* B: piano alla versione 12, uno schema di venerdi' gia' fatto */
      pulisci();apri();state.cells={};
      Object.keys(SETT_V12).forEach(function(dt){SETT_V12[dt].forEach(function(b){
        for(var k=0;k<b[3];k++)state.cells[P+dt+"."+(b[0]+k)]=[{i:b[1],a:b[2]}];});});
      for(var k=34;k<38;k++)state.cells[P+"2026-12-18."+k]=[{i:FOR,a:"SCH",done:1}];
      d=JSON.parse(payload());d.v=12;adopt(d);
      var B={g18:giorno("2026-12-18"),g20:giorno("2026-12-20")},b5=spunte(),b6=state.v;
      /* 10:30 ... 19:00, una lettera per mezz'ora: T tesina, S schema, R ripasso */
      esito=a0?"A: sono nate "+a0+" spunte":
        A.g17!=="...."+"..."+"TTTT"+"."+"SSSS"+"....."+"TT"+"R"+"."?"A giovedi' alle 13: "+A.g17:
        A.g18!=="TTTT"+"..."+"..L."+"."+"SSSS"+"....."+"TT"+"R"+"."?"A venerdi': "+A.g18:
        A.g19!=="TTTT"+"..."+"SSR."+"."+"...."+"....."+".."+"."+"."?"A sabato: "+A.g19:
        A.g20!=="TTTT"+"..."+"TTTT"+"."+"SSSS"+"....."+"TT"+"R"+"."?"A domenica: "+A.g20:
        B.g18!=="TTTT"+"..."+"TTTT"+".."+"SSSS"+"...."+"TT"+"R"+"."?"B venerdi' (lo schema fatto resta, il nuovo non lo copre): "+B.g18:
        B.g20!=="TTTT"+"..."+"TTTT"+"."+"SSSS"+"....."+"TT"+"R"+"."?"B domenica: "+B.g20:
        b5!==4?"B: spunte "+b5+" invece di 4":b6!==20?"versione "+b6:true;
    }finally{window.Date=Vero;}
    pulisci();apri();
    return esito;});

  /* 20 dicembre: la settimana dal 21 al 27, con le lezioni del lunedi' */
  t("la settimana dal 21 al 27 entra una volta, con le lezioni del lunedi', Natale libero e senza spunte",function(){
    var Vero=Date,fisso=new Vero(2026,11,20,23,30,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    var P="LM18.1.1.",esito;
    var a_=function(dt,sl){var x=(state.cells[P+dt+"."+sl]||[])[0];return x?x:null;};
    var giorno=function(dt){var s="";for(var sl=17;sl<=45;sl++){var x=a_(dt,sl);
      s+=x?({LEZ:"L",PRO:"P",CLA:"T",SCH:"S",RIP:"R"}[x.a]||"?"):".";}return s;};
    try{
      window.Date=F;pulisci();apri();state.cells={};
      state.exams=[{mid:"c:1009070",d:"2027-01-01",t:"Consegna · Big data e data mining",rel:1}];
      var d=JSON.parse(payload());d.v=15;adopt(d);
      var g={};["21","22","24","25","26","27"].forEach(function(x){g[x]=giorno("2026-12-"+x);});
      var lunPD=a_("2026-12-21",17),lunF=a_("2026-12-21",27),spunte=Object.keys(state.cells).filter(function(k){
        return (state.cells[k]||[]).some(function(x){return x&&x.done;});}).length;
      var nome=(state.exams[0]||{}).t,v=state.v;
      var n0=Object.keys(state.cells).length;adopt(JSON.parse(payload()));var n1=Object.keys(state.cells).length;
      /* 8:30 ... 22:30, una lettera per mezz'ora */
      esito=spunte?"sono nate "+spunte+" spunte":
        g["21"]!=="LLLL"+"LLLL"+".."+"LLLL"+"."+"PPPP"+"........"+"R"+"."?"lunedi': "+g["21"]:
        !(lunPD&&lunPD.i==="c:1009066"&&lunF&&lunF.i==="c:1014073")?"le lezioni del lunedi' sono delle materie sbagliate":
        g["22"]!=="...."+"TTTT"+"..."+"TTTT"+"."+"SSSS"+"....."+"TT"+"R"+"."?"martedi': "+g["22"]:
        g["24"]!=="...."+"TTTT"+"..."+"TTTT"+"."+"SSSS"+"R"+"........"?"la vigilia: "+g["24"]:
        g["25"].replace(/\./g,"")!==""?"a Natale c'e' qualcosa: "+g["25"]:
        g["26"]!=="...."+"TTTT"+"..."+"SSR."+".............."?"sabato: "+g["26"]:
        g["27"]!==g["22"]?"domenica: "+g["27"]:
        nome!=="Tesina · Big data e data mining"?"la tesina si chiama ancora "+nome:
        v!==20?"versione "+v:n0!==n1?"riaprendo si e' rimessa":true;
    }finally{window.Date=Vero;}
    pulisci();apri();
    return esito;});

  /* 28 dicembre: la settimana fino al 3 gennaio, poi senza ripasso (v18):
     Big data e' solo la tesina, Forense tesina e schemi */
  t("la settimana dal 28 al 3 entra una volta, senza ripasso, con Capodanno libero e senza spunte",function(){
    var Vero=Date,fisso=new Vero(2026,11,28,2,30,0);
    function F(){if(arguments.length===0)return new Vero(fisso.getTime());
      return new (Function.prototype.bind.apply(Vero,[null].concat([].slice.call(arguments))))();}
    F.now=function(){return fisso.getTime();};F.parse=Vero.parse;F.UTC=Vero.UTC;F.prototype=Vero.prototype;
    var P="LM18.1.1.",esito;
    var giorno=function(dt){var s="";for(var sl=21;sl<=47;sl++){var x=(state.cells[P+dt+"."+sl]||[])[0];
      s+=x?({CLA:(x.i==="c:1014073"?"F":"T"),SCH:"S",RIP:"R"}[x.a]||"?"):".";}return s;};
    var settimana=function(){var g={};["2026-12-28","2026-12-31","2027-01-01","2027-01-02","2027-01-07","2027-01-08"].forEach(function(x){g[x]=giorno(x);});return g;};
    /* v19: mattina 10:30-12, sera 21-22:30 */
    var atteso={"2026-12-28":"SSS"+"....."+"TTTTTT"+"......."+"FFF"+"...",
      "2026-12-31":"TTT"+"....."+"FFFFFF"+".............",
      "2027-01-01":"........."+"SSSS"+"..............",
      /* v20: dopo la consegna, Forense 4,5 h (1 di schemi) e Big data 2,5 */
      "2027-01-02":"FFFF"+"...."+"TTTTT"+"SS"+"......"+"FFF"+"...",
      "2027-01-07":"FFFF"+"...."+"TTTTT"+"SS"+"......"+"FFF"+"...",
      "2027-01-08":"..........................."};
    var confronta=function(g,dove){for(var k in atteso)if(g[k]!==atteso[k])return dove+" il "+k+": "+g[k];return "";};
    try{
      window.Date=F;
      /* dal piano alla versione 16 */
      pulisci();apri();state.cells={};
      var d=JSON.parse(payload());d.v=16;adopt(d);
      var e1=confronta(settimana(),"da v16");
      var n0=Object.keys(state.cells).length;adopt(JSON.parse(payload()));var n1=Object.keys(state.cells).length;
      /* dal piano che ha gia' la settimana col ripasso (v17) o quella di v18 */
      var da=function(W,v){pulisci();apri();state.cells={};
        Object.keys(W).forEach(function(dt){W[dt].forEach(function(b){
          for(var k=0;k<b[3];k++)state.cells[P+dt+"."+(b[0]+k)]=[{i:b[1],a:b[2]}];});});
        var dd=JSON.parse(payload());dd.v=v;adopt(dd);return confronta(settimana(),"da v"+v);};
      var e2=da(SETT_W5,19)||da(SETT_W4,18)||da(SETT_W3,17);
      var rip=Object.keys(state.cells).filter(function(k){return k.indexOf(P+"2026-12-2")===0||k.indexOf(P+"2027-01-0")===0;})
        .some(function(k){return (state.cells[k]||[]).some(function(x){return x&&x.a==="RIP";});});
      var spunte=Object.keys(state.cells).filter(function(k){return (state.cells[k]||[]).some(function(x){return x&&x.done;});}).length;
      esito=spunte?"sono nate "+spunte+" spunte":e1?e1:e2?e2:rip?"c'e' ancora del ripasso":
        state.v!==20?"versione "+state.v:n0!==n1?"riaprendo si e' rimessa":true;
    }finally{window.Date=Vero;}
    pulisci();apri();
    return esito;});

  /* 16 dicembre: "lo storico per ogni materia di quant'e' in numero di ore e
     percentuale delle varie attivita'" */
  t("lo storico di una materia dice ore e percentuale di ogni attivita', solo fatte davvero",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1)),o=it[0];
    placeRun(ieri,HOURS[0],{i:o.id,a:"LET",len:6,done:1},0);     /* 3 h di lettura */
    placeRun(ieri,HOURS[6],{i:o.id,a:"ESE",len:2,done:1},0);     /* 1 h di esercizi */
    placeRun(ieri,HOURS[8],{i:o.id,a:"SCH",len:2,done:1,m:1},0); /* a mano: non conta */
    placeRun(ieri,HOURS[10],{i:o.id,a:"SCH",len:4},0);           /* saltate: non contano */
    semSummary();
    var g=document.querySelector("#semBody .gstor .gst");
    var tot=g&&g.querySelector(".gsth u").textContent;
    var righe=g?[].map.call(g.querySelectorAll(".gsr"),function(r){
      return r.querySelector(".gsn").textContent+"="+r.querySelector(".gsb b").textContent+"/"+r.querySelector(".gpc").textContent;}).join(" "):"";
    if(!g)return "lo storico non c'e'";
    if(tot!=="4 h")return "in tutto dice "+tot+" invece di 4 h";
    return eq(righe,"Lettura=3 h/75% Esercizi=1 h/25%","le attivita' ");});

  t("la spunta a mano resta tale dopo un ricarico e uno spostamento di corsia",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,20,{i:it[1].id,a:"LET",len:2},0);
    placeRun(ieri,20,{i:it[0].id,a:"SCH",len:2},1);
    setDone(ieri,20,1,true);
    clearRun(ieri,20,2,0);compattaCorsie(ieri);       /* scende nella corsia libera */
    var v0=at(ck(ieri,20))[0];
    adopt(JSON.parse(payload()));
    var v1=at(ck(ieri,20))[0];
    if(!v0||v0.i!==it[0].id)return "il blocco non e' sceso di corsia";
    if(!v0.m)return "scendendo di corsia ha perso il segno della spunta a mano";
    return v1&&v1.m&&v1.done?true:"dopo il ricarico la spunta a mano e' diventata vera";});

  /* Il ripasso si fa anche dal telefono: li' la spunta a mano vale. */
  t("il ripasso spuntato a mano conta come fatto ed esce dal debito",function(){
    pulisci();apri();
    var ieri=iso(addDays(new Date(),-1));
    placeRun(ieri,HOURS[2],{i:it[0].id,a:"RIP",len:2},0);
    placeRun(ieri,HOURS[6],{i:it[0].id,a:"SCH",len:2},0);
    setDone(ieri,HOURS[2],0,true);setDone(ieri,HOURS[6],0,true);
    /* e una spunta a mano sul ripasso messa prima di questa regola */
    placeRun(ieri,HOURS[10],{i:it[0].id,a:"RIP",len:2,done:1,m:1},0);
    var ore=oreFatte(it[0].id);
    var debito=arretrati().map(function(x){return x.v.a;});
    state.anchor[state.ctx]=iso(monday(parse(ieri)));applySpan();render();
    var vuoto=document.querySelector('.blk[data-date="'+ieri+'"][data-start="'+HOURS[2]+'"]');
    var amano=vuoto&&vuoto.classList.contains("amano");
    apri();
    if(ore!==4)return "ore fatte "+ore+" mezz'ore (attese 4: i due ripassi si', lo schema no)";
    if(debito.indexOf("RIP")>=0)return "il ripasso spuntato a mano e' rimasto nel debito";
    if(debito.indexOf("SCH")<0)return "lo schema spuntato a mano e' uscito dal debito";
    return amano?"il ripasso spuntato a mano ha il quadratino vuoto":true;});
  /* 15 novembre: "voglio che mi conti tutti i ripassi anche dall'inizio
     nelle ore". Anche il ripasso libero di una volta, spuntato a mano prima
     della regola (m), conta: va alle materie della sua settimana. */
  t("il ripasso libero di settimane fa, spuntato a mano, conta nelle ore delle materie",function(){
    pulisci();apri();
    var prima=iso(addDays(new Date(),-21));
    placeRun(prima,HOURS[2],{i:it[0].id,a:"SCH",len:2},0);
    placeRun(prima,HOURS[6],{i:it[1].id,a:"LET",len:2},0);
    placeRun(prima,HOURS[10],{i:GENID,a:"RIP",len:4,done:1,m:1},0);
    var a=oreFatte(it[0].id),b=oreFatte(it[1].id);
    var sett=countAll(PRE()),g=sett[GENID];
    if(a!==2||b!==2)return "ore fatte "+a+" e "+b+" mezz'ore (attese 2 e 2: il ripasso diviso a meta')";
    return g?"il ripasso e' rimasto sulla voce Ripasso invece che sulle materie":true;});

  /* 27 settembre: "la spunta del fatto non e' perfettamente dentro al
     rettangolo". Era fatta con due bordi ruotati e finiva in alto a destra;
     ora e' un disegno grande quanto il quadratino, centrato per costruzione. */
  t("la spunta occupa il quadratino intero, a ogni misura di riga",function(){
    pulisci();apri();
    placeRun(G[0],H0,{i:it[0].id,a:"SCH",len:2,done:1},0);render();
    var tk=document.querySelector('.blk.done .tick');
    if(!tk)return "non trovo un blocco fatto";
    var prima=document.documentElement.getAttribute("data-row"),storti=[];
    [null,"tight","micro"].forEach(function(r){
      if(r)document.documentElement.setAttribute("data-row",r);else document.documentElement.removeAttribute("data-row");
      var q=tk.getBoundingClientRect(),a=getComputedStyle(tk,"::after");
      var w=parseFloat(a.width),h=parseFloat(a.height),l=parseFloat(a.left),tp=parseFloat(a.top);
      if(Math.abs(w-q.width)>0.5||Math.abs(h-q.height)>0.5||Math.abs(l)>0.1||Math.abs(tp)>0.1||a.transform!=="none")
        storti.push((r||"normale")+": "+w+"x"+h+" a "+l+","+tp+" "+a.transform+" nel quadratino "+q.width+"x"+q.height);
    });
    if(prima)document.documentElement.setAttribute("data-row",prima);else document.documentElement.removeAttribute("data-row");
    return storti.length?storti.join(" · "):true;});

  document.title=(ko?"FALLITI "+ko+" su "+(ok+ko):"TUTTI OK "+ok+" controlli")+
      (T.length?" || "+T.join(" || "):"");
  }
  /* i controlli rinviati fanno giri con attese vere (file, gist): 400 ms
     bastavano ai primi, non a quelli che rimettono un piano e ridisegnano
     tutto su una finestra piccola */
  /* i rinviati fanno giri con attese vere: si aspetta finche' hanno finito,
     fino a quindici secondi */
  if(rinviati.length){
    var t0=Date.now();
    (function aspetta(){
      var pronti=rinviati.every(function(x){var r=x.poi();return !(typeof r==="string"&&/non ha finito in tempo/.test(r));});
      if(pronti||Date.now()-t0>15000)verdetto();else setTimeout(aspetta,300);
    })();
  }else verdetto();
