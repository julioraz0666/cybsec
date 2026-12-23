
(()=> {
const el=document.getElementById("app"),toastEl=document.getElementById("toast"),cfg=window.CYBERCLUB_CONFIG||{};
let sb=null,sess=null,me=null,page="dashboard",cache={events:[],courses:[],challenges:[],seasons:[]};
let cyberBotContext={page:"assistant"},cyberBotDrag=false,notificationPoll=null;
let appState={maintenance:false,registrations_open:true,club_name:cfg.clubName||"Cyber Club University",club_tagline:"Plateforme de cybersécurité",club_description:"Apprenez. Pratiquez. Capturez le drapeau.",logo_path:null,invitation_base_url:"",flag_format:"CYBERCLUB{...}",ai_enabled:false,ai_ctf_mode:"general_only"};
const esc=(v="")=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
const fmt=v=>v?new Date(v).toLocaleString("fr-FR"):"—";
const toast=m=>{toastEl.textContent=m;toastEl.classList.add("show");setTimeout(()=>toastEl.classList.remove("show"),2400)};
const roles={member:"MEMBRE",trainer:"FORMATEUR",organizer:"ORGANISATEUR CTF",admin:"ADMIN"};
const routeLabels={dashboard:"Tableau de bord",courses:"Cours",training:"Entraînement",teams:"Équipes",ctf:"CTF hebdomadaire",archives:"Archives CTF",calendar:"Calendrier",leaderboard:"Classements",writeups:"Write-ups",announcements:"Annonces",notifications:"Notifications",statistics:"Statistiques personnelles",profile:"Profil",assistant:"Assistant IA",supervision:"Suivi des membres",live:"CTF en direct",trainer:"Formateur",organizer:"Organisation CTF",admin:"Administration"};
const statusLabels={ACTIVE:"ACTIF",PENDING:"EN ATTENTE",SUSPENDED:"SUSPENDU",REJECTED:"REFUSÉ"};
const statusLabel=v=>statusLabels[v]||v||"—";
const difficultyLabels={Easy:"Facile",Medium:"Moyen",Hard:"Difficile"};
const difficultyLabel=v=>difficultyLabels[v]||v||"—";
const categoryLabels={Crypto:"Cryptographie",Web:"Web",Forensics:"Analyse forensique",Steganography:"Stéganographie",OSINT:"OSINT",Reverse:"Rétro-ingénierie",Pwn:"Exploitation binaire",Misc:"Divers"};
const categoryLabel=v=>categoryLabels[v]||v||"—";
const calendarTypeLabels={TRAINING:"Formation",MEETING:"Réunion",WORKSHOP:"Atelier",OTHER:"Autre",CTF:"CTF"};
const calendarTypeLabel=v=>calendarTypeLabels[v]||v||"Événement";
const countdownValue=(start,end)=>{
  const now=Date.now(),s=new Date(start).getTime(),e=end?new Date(end).getTime():NaN;
  let target=s,prefix="Commence dans";
  if(Number.isFinite(s)&&now>=s){if(Number.isFinite(e)&&now<e){target=e;prefix="Se termine dans"}else return "Terminé"}
  if(!Number.isFinite(target))return "Date indisponible";
  let sec=Math.max(0,Math.floor((target-now)/1000)),d=Math.floor(sec/86400);sec%=86400;let h=Math.floor(sec/3600);sec%=3600;let m=Math.floor(sec/60),ss=sec%60;
  return `${prefix} ${d?d+" j ":""}${String(h).padStart(2,"0")} h ${String(m).padStart(2,"0")} min ${String(ss).padStart(2,"0")} s`;
};
const bindCountdowns=(root=document)=>{root.querySelectorAll("[data-countdown]").forEach(node=>{const update=()=>{if(!document.body.contains(node)){clearInterval(timer);return}node.textContent=countdownValue(node.dataset.start,node.dataset.end||null)};update();const timer=setInterval(update,1000)})};
const errFr=e=>{let m=String(e?.message||e||"Erreur inconnue");let low=m.toLowerCase();if(low.includes("invalid login credentials"))return "Adresse e-mail ou mot de passe incorrect.";if(low.includes("email not confirmed"))return "Confirme d'abord ton adresse e-mail.";if(low.includes("user already registered"))return "Cette adresse e-mail est déjà inscrite.";if(low.includes("email rate limit"))return "Trop d'e-mails ont été demandés. Réessaie un peu plus tard.";if(low.includes("password should be"))return "Le mot de passe ne respecte pas les exigences de sécurité.";if(low.includes("database error saving new user"))return "Impossible de créer le compte. Vérifie que l’invitation est encore valide et n’a pas déjà été utilisée.";if(low.includes("fetch"))return "Impossible de joindre le serveur. Vérifie ta connexion Internet.";return m};
const rb=r=>r==="admin"?"red":r==="organizer"?"yellow":r==="trainer"?"purple":"green";
const nav=(route,label)=>`<button class="nav-btn ${page===route?"active":""}" data-r="${esc(route)}">${esc(label)}</button>`;
const stat=(i,l,v)=>`<div class="card"><span class="muted">${i} ${l}</span><div class="stat">${esc(v)}</div></div>`;
const empty=t=>`<div class="empty">${esc(t)}</div>`;
const raw=html=>({__raw:true,html});
const cell=x=>x&&typeof x==="object"&&x.__raw===true?x.html:esc(x);
const table=(title,heads,rows)=>`<div class="card tablewrap mt"><h2>${esc(title)}</h2><table><thead><tr>${heads.map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(x=>`<td>${cell(x)}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${heads.length}">Aucune donnée.</td></tr>`}</tbody></table></div>`;
const csvSafe=v=>{let t=String(v??"");if(/^[=+\-@]/.test(t))t="\'"+t;return `"${t.replaceAll('"','""')}"`};
const configured=()=>cfg.supabaseUrl&&cfg.supabaseKey;
const appBaseUrl=()=>`${location.origin}${location.pathname}`;
const safeHttpUrl=v=>{try{let u=new URL(String(v||""),location.href);return (u.protocol==="http:"||u.protocol==="https:")?u.href:""}catch{return ""}};
const copyText=async text=>{try{await navigator.clipboard.writeText(String(text||""));return true}catch{try{let t=document.createElement("textarea");t.value=String(text||"");t.style.position="fixed";t.style.opacity="0";document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();return true}catch{return false}}};

function ensureCyberBotStyles(){
  if(document.getElementById("cyberbotStyles"))return;
  let st=document.createElement("style");st.id="cyberbotStyles";st.textContent=`
  #cyberbotWidget{position:fixed;right:22px;bottom:22px;z-index:1200;display:flex;align-items:flex-end;gap:10px;touch-action:none;user-select:none}
  #cyberbotWidget .cb-bubble{max-width:260px;background:rgba(13,20,36,.96);color:#eef7ff;border:1px solid rgba(112,196,255,.35);box-shadow:0 14px 38px rgba(0,0,0,.35);border-radius:16px 16px 4px 16px;padding:10px 12px;font-size:13px;line-height:1.35;opacity:0;transform:translateY(8px);pointer-events:none;transition:.2s}
  #cyberbotWidget.show-bubble .cb-bubble{opacity:1;transform:none}
  #cyberbotWidget .cb-mascot{width:72px;height:82px;border:0;background:transparent;padding:0;cursor:grab;filter:drop-shadow(0 12px 15px rgba(0,0,0,.35));animation:cbFloat 3.2s ease-in-out infinite}
  #cyberbotWidget .cb-mascot:active{cursor:grabbing}
  #cyberbotWidget .cb-eye{animation:cbBlink 5s infinite;transform-origin:center}
  #cyberbotWidget .cb-dot{animation:cbPulse 1.8s ease-in-out infinite}
  .ai-sources{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}.ai-source{border:1px solid rgba(111,190,255,.35);background:rgba(55,120,180,.12);color:inherit;border-radius:999px;padding:6px 9px;cursor:pointer;font-size:12px}
  .ai-source:hover{background:rgba(55,120,180,.24)}
  .ai-lesson-btn{margin-top:8px}
  @keyframes cbFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
  @keyframes cbBlink{0%,45%,48%,100%{transform:scaleY(1)}46%,47%{transform:scaleY(.12)}}
  @keyframes cbPulse{0%,100%{opacity:.45}50%{opacity:1}}
  @media(max-width:700px){#cyberbotWidget{right:12px;bottom:12px}.cb-bubble{display:none!important}#cyberbotWidget .cb-mascot{width:62px;height:72px}}
  `;document.head.appendChild(st);
}
const cyberBotSvg=()=>`<svg viewBox="0 0 90 100" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#67d9ff"/><stop offset="1" stop-color="#745bff"/></linearGradient></defs><path d="M45 8v10" stroke="#7be0ff" stroke-width="4" stroke-linecap="round"/><circle class="cb-dot" cx="45" cy="7" r="4" fill="#ffdc68"/><rect x="12" y="20" width="66" height="55" rx="20" fill="#101a2d" stroke="url(#cbg)" stroke-width="4"/><rect x="22" y="31" width="46" height="27" rx="11" fill="#08111f"/><g class="cb-eye"><circle cx="34" cy="44" r="5" fill="#76e6ff"/><circle cx="56" cy="44" r="5" fill="#76e6ff"/></g><path d="M35 63c6 5 14 5 20 0" fill="none" stroke="#92f1b7" stroke-width="3" stroke-linecap="round"/><path d="M22 76l-8 13M68 76l8 13M34 76l-3 17M56 76l3 17" stroke="#707fff" stroke-width="5" stroke-linecap="round"/></svg>`;
const botHint=()=>{
  if(page==="courses")return "Je peux expliquer une leçon ou retrouver le bon cours.";
  if(page==="training")return "Besoin d’un indice pédagogique pour un défi ?";
  if(page==="ctf")return appState.ai_ctf_mode==="disabled"?"Je reste discret pendant ce CTF.":"Je respecte les règles IA du CTF en cours.";
  if(page==="calendar")return "Je peux t’aider à retrouver le prochain événement.";
  if(page==="statistics")return "Je peux t’aider à interpréter ta progression et choisir quoi travailler ensuite.";
  if(page==="profile")return "Je peux t’indiquer où continuer ta progression.";
  return "Salut ! Je suis CyberBot. Clique sur moi pour demander de l’aide.";
};
function setCyberBotContext(ctx={}){cyberBotContext={page:page,...ctx};let w=document.getElementById("cyberbotWidget"),b=w?.querySelector(".cb-bubble");if(b)b.textContent=botHint()}
function removeCyberBot(){document.getElementById("cyberbotWidget")?.remove()}
function mountCyberBot(){
  removeCyberBot();if(!me||!appState.ai_enabled)return;ensureCyberBotStyles();
  let w=document.createElement("div");w.id="cyberbotWidget";w.className="show-bubble";w.innerHTML=`<div class="cb-bubble">${esc(botHint())}</div><button class="cb-mascot" type="button" aria-label="Ouvrir CyberBot">${cyberBotSvg()}</button>`;document.body.appendChild(w);
  let btn=w.querySelector(".cb-mascot"),start=null,moved=false;
  const saved=localStorage.getItem("cyberbot-pos");if(saved){try{let pos=JSON.parse(saved);if(Number.isFinite(pos.x)&&Number.isFinite(pos.y)){w.style.right="auto";w.style.bottom="auto";w.style.left=Math.max(4,Math.min(innerWidth-85,pos.x))+"px";w.style.top=Math.max(4,Math.min(innerHeight-95,pos.y))+"px"}}catch{}}
  btn.addEventListener("pointerdown",e=>{start={x:e.clientX,y:e.clientY,left:w.getBoundingClientRect().left,top:w.getBoundingClientRect().top};moved=false;cyberBotDrag=true;btn.setPointerCapture(e.pointerId)});
  btn.addEventListener("pointermove",e=>{if(!start||!cyberBotDrag)return;let dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dx)+Math.abs(dy)>7)moved=true;if(moved){w.style.right="auto";w.style.bottom="auto";w.style.left=Math.max(4,Math.min(innerWidth-85,start.left+dx))+"px";w.style.top=Math.max(4,Math.min(innerHeight-95,start.top+dy))+"px"}});
  btn.addEventListener("pointerup",e=>{if(start&&moved){let r=w.getBoundingClientRect();localStorage.setItem("cyberbot-pos",JSON.stringify({x:r.left,y:r.top}))}else showAiModal({...cyberBotContext,page:cyberBotContext.page||page});start=null;cyberBotDrag=false;try{btn.releasePointerCapture(e.pointerId)}catch{}});
  setTimeout(()=>w.classList.remove("show-bubble"),5200);
}
async function tryCyberBotNavigation(message,modal){
  let t=String(message||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  let routes=[
    [/\b(calendrier|prochain evenement|evenements?)\b/,"calendar","J’ouvre le calendrier."],
    [/\b(profil|photo de profil)\b/,"profile","J’ouvre ton profil."],
    [/\b(classement|classements|rang)\b/,"leaderboard","J’ouvre les classements."],
    [/\b(equipe|equipes)\b/,"teams","J’ouvre les équipes."],
    [/\b(entrainement|training|arene)\b/,"training","J’ouvre l’arène d’entraînement."],
    [/\b(archives? ctf|anciens? ctf)\b/,"archives","J’ouvre les archives CTF."],
    [/\b(ctf hebdomadaire|weekly ctf|competition)\b/,"ctf","J’ouvre le CTF hebdomadaire."],
    [/\b(cours|lecons?)\b/,"courses","J’ouvre les cours."]
  ];
  if(!/(ouvre|aller|va |montre|affiche|emmene|navigue|trouve)/.test(t))return null;
  if(/cours/.test(t)){
    let co=cache.courses||[];if(!co.length){let r=await sb.from("courses").select("id,title").eq("published",true);co=r.data||[];cache.courses=co}
    let best=co.find(x=>t.includes(String(x.title||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")));
    if(best){modal?.remove();await go("courses");setTimeout(()=>openCourse(best.id),80);return `J’ouvre le cours « ${best.title} ».`}
  }
  let hit=routes.find(([re])=>re.test(t));if(!hit)return null;modal?.remove();await go(hit[1]);return hit[2];
}

const brandLogo=()=>{if(appState.logo_path&&sb){let u=sb.storage.from("branding").getPublicUrl(appState.logo_path)?.data?.publicUrl,u2=safeHttpUrl(u);if(u2)return `<img class="brand-logo" src="${esc(u2)}" alt="Logo du club">`}return `<div class="logo">CC</div>`};
const avatarSignedUrl=async path=>{if(!path)return "";let {data,error}=await sb.storage.from("avatars").createSignedUrl(path,3600);return error?"":safeHttpUrl(data?.signedUrl)};
const normalizeInvite=v=>String(v||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
const inviteFromUrl=()=>{
  const q=new URLSearchParams(location.search);
  let v=q.get("invite")||q.get("code")||q.get("member_code")||"";
  if(!v&&location.hash){
    const h=location.hash.replace(/^#/,"");
    if(h.includes("=")){
      const hp=new URLSearchParams(h);
      v=hp.get("invite")||hp.get("code")||hp.get("member_code")||"";
    }
  }
  return normalizeInvite(v);
};
const currentInvite=()=>{
  const fromUrl=inviteFromUrl();
  if(fromUrl){sessionStorage.setItem("invite",fromUrl);return fromUrl}
  return normalizeInvite(sessionStorage.getItem("invite")||"");
};
const invitationBaseUrl=()=>{let u=safeHttpUrl(appState.invitation_base_url||"");if(!u)return appBaseUrl();return u.endsWith("/")?u:u+"/"};
const inviteLink=code=>{try{let u=new URL(invitationBaseUrl());u.searchParams.set("invite",String(code||"").trim().toUpperCase());return u.toString()}catch{return `${appBaseUrl()}?invite=${encodeURIComponent(String(code||"").trim().toUpperCase())}`}};
const inviteReasonLabels={INVALID:"Invitation invalide.",USED:"Cette invitation a déjà été utilisée.",EXPIRED:"Cette invitation a expiré.",REVOKED:"Cette invitation a été révoquée.",REGISTRATIONS_CLOSED:"Les inscriptions sont actuellement fermées.",RATE_LIMITED:"Trop de vérifications. Réessaie dans une minute."};
const inviteReasonLabel=v=>inviteReasonLabels[v]||"Invitation indisponible.";
const inviteStatusLabels={AVAILABLE:"Disponible",USED:"Utilisée",EXPIRED:"Expirée",REVOKED:"Révoquée"};
const inviteStatusLabel=v=>inviteStatusLabels[v]||v||"—";
const inviteBadgeClass=v=>v==="AVAILABLE"?"green":v==="USED"?"cyan":v==="EXPIRED"?"yellow":"red";
const renderInviteQR=(node,code)=>{if(!node)return;node.innerHTML="";if(!code)return;let link=inviteLink(code);let intro=document.createElement("p");intro.className="muted";intro.textContent="Scanne ce QR code : il ouvre directement la page d’inscription avec le code de 5 caractères.";node.appendChild(intro);if(window.QRCode){let box=document.createElement("div");box.className="qrbox";node.appendChild(box);new QRCode(box,{text:link,width:210,height:210,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M})}let p=document.createElement("p");p.className="muted smallbreak";let a=document.createElement("a");a.href=link;a.target="_blank";a.rel="noopener noreferrer";a.textContent=link;p.appendChild(a);node.appendChild(p)};
const downloadInviteQR=node=>{let canvas=node?.querySelector("canvas"),img=node?.querySelector("img"),href=canvas?.toDataURL("image/png")||img?.src;if(!href)return toast("❌ QR code indisponible.");let a=document.createElement("a");a.href=href;a.download="invitation-cyber-club.png";a.click()};
function showInvitationModal(inv){
  let d=document.createElement("div");d.className="modalbg";
  d.innerHTML=`<div class="modal"><div class="modal-head"><div><h2>▦ Invitation à usage unique</h2><p class="muted">QR code valable pour une seule création de compte</p></div><button id="invClose">✕</button></div><div class="notice mt"><strong>Une seule utilisation</strong><p>Partage ce QR code avec un seul futur membre. Dès qu’un compte est créé avec cette invitation, le QR et son code deviennent définitivement inutilisables. Expiration : <strong>${esc(fmt(inv.expires_at))}</strong>.</p></div><div id="uniqueInviteQR" class="center-qr"></div><div class="card mt"><small class="muted">Code de secours</small><div class="invite-code-line"><code>${esc(inv.code||"")}</code></div></div><div class="actions mt"><a class="btn primary" id="invOpenLink" target="_blank" rel="noopener noreferrer">Ouvrir le lien</a><button class="btn secondary" id="invCopyLink">Copier le lien</button><button class="btn ghost" id="invCopyCode">Copier le code</button><button class="btn ghost" id="invDownload">Télécharger le QR</button></div></div>`;
  document.body.appendChild(d);
  let qr=d.querySelector("#uniqueInviteQR");renderInviteQR(qr,inv.code);d.querySelector("#invOpenLink").href=inviteLink(inv.code);
  d.querySelector("#invClose").onclick=()=>d.remove();
  d.onclick=e=>{if(e.target===d)d.remove()};
  d.querySelector("#invCopyLink").onclick=async()=>{await navigator.clipboard.writeText(inviteLink(inv.code));toast("✅ Lien d’invitation copié")};
  d.querySelector("#invCopyCode").onclick=async()=>{await navigator.clipboard.writeText(inv.code);toast("✅ Code d’invitation copié")};
  d.querySelector("#invDownload").onclick=()=>downloadInviteQR(qr);
}

function setup(){el.innerHTML=`<section class="public-shell"><div class="auth-card"><div class="brand"><div class="logo">CC</div><div><strong>CYBER CLUB</strong><small>Configuration Supabase</small></div></div><div class="warning-box mt"><h3>Renseigne le fichier config.js</h3><p>Exécute <span class="code">supabase/schema.sql</span>, puis ajoute l’URL du projet et la clé publique.</p></div><pre class="card">window.CYBERCLUB_CONFIG = {
  supabaseUrl: "https://xxxxx.supabase.co",
  supabaseKey: "sb_publishable_xxxxx"
};</pre></div></section>`}
function landing(){
  removeCyberBot();
  document.title = appState.club_name || "Cyber Club";

  const clubName = appState.club_name || "CYBSEC ENI";
  const tagline = appState.club_tagline || "Plateforme de cybersécurité";
  const desc = appState.club_description === "Apprends. Pratique. Capture le flag."
    ? "Apprenez. Pratiquez. Progressez."
    : (appState.club_description || "Apprenez. Pratiquez. Progressez.");

  el.innerHTML = `
    <section class="public-shell landing-v3">
      <div class="landing-v3-bg"></div>

      <div class="landing-v3-container">

        <header class="landing-v3-header">
          <div class="brand">
            ${brandLogo()}
            <div>
              <strong>${esc(clubName)}</strong>
              <small>${esc(tagline)}</small>
            </div>
          </div>

          <nav class="landing-nav">
            <span>Le club</span>
            <span>Formation</span>
            <span>CTF</span>
            <span>Communauté</span>
          </nav>

          <button class="btn landing-login" id="loginTop">
            Espace membre
          </button>
        </header>

        <main>

          <section class="landing-v3-hero">

            <div class="landing-v3-copy">

              <div class="landing-kicker">
                <span class="kicker-line"></span>
                CYBERSÉCURITÉ · ENI FIANARANTSOA
              </div>

              <h1>
                La cybersécurité
                <span>se pratique.</span>
              </h1>

              <p class="landing-description">
                ${esc(desc)}
                Une plateforme dédiée à l'apprentissage technique,
                à l'entraînement et aux compétitions du club.
              </p>

              <div class="landing-v3-actions">
                <button class="btn landing-primary" id="loginB">
                  Accéder à la plateforme
                  <span>→</span>
                </button>

                ${
                  appState.registrations_open
                    ? `
                      <button class="btn landing-secondary" id="regB">
                        Rejoindre le club
                      </button>
                    `
                    : `
                      <span class="landing-closed">
                        Inscriptions temporairement fermées
                      </span>
                    `
                }
              </div>

              <div class="landing-meta">
                <div>
                  <strong>01</strong>
                  <span>Apprendre</span>
                </div>

                <div>
                  <strong>02</strong>
                  <span>Pratiquer</span>
                </div>

                <div>
                  <strong>03</strong>
                  <span>Compétition</span>
                </div>
              </div>

            </div>

            <div class="landing-terminal">

              <div class="terminal-window">

                <div class="terminal-top">
                  <div class="terminal-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>

                  <span>cybsec@eni:~</span>

                  <span class="terminal-status">
                    ONLINE
                  </span>
                </div>

                <div class="terminal-body">

                  <div class="terminal-line">
                    <span class="terminal-prompt">$</span>
                    <span>whoami</span>
                  </div>

                  <div class="terminal-output">
                    CYBSEC ENI
                  </div>

                  <div class="terminal-line">
                    <span class="terminal-prompt">$</span>
                    <span>cat club.txt</span>
                  </div>

                  <div class="terminal-output muted-output">
                    Cybersecurity Student Community
                  </div>

                  <div class="terminal-line">
                    <span class="terminal-prompt">$</span>
                    <span>ls activities/</span>
                  </div>

                  <div class="terminal-files">
                    <span>training</span>
                    <span>ctf</span>
                    <span>workshops</span>
                    <span>research</span>
                  </div>

                  <div class="terminal-line terminal-last">
                    <span class="terminal-prompt">$</span>
                    <span class="cursor"></span>
                  </div>

                </div>

              </div>

              <div class="terminal-caption">
                <span>ENI · Fianarantsoa</span>
                <span>CYBSEC</span>
              </div>

            </div>

          </section>


          <section class="landing-section">

            <div class="section-heading">
              <div>
                <span class="section-label">LE CLUB</span>
                <h2>Apprendre au-delà de la théorie.</h2>
              </div>

              <p>
                Des activités orientées pratique pour développer
                des compétences en réseau, systèmes et cybersécurité.
              </p>
            </div>


            <div class="landing-feature-grid">

              <article class="landing-feature">
                <span class="feature-number">01</span>
                <h3>Formation</h3>
                <p>
                  Cours, ressources et exercices pour construire
                  progressivement des bases solides.
                </p>
                <span class="feature-arrow">↗</span>
              </article>

              <article class="landing-feature">
                <span class="feature-number">02</span>
                <h3>Entraînement</h3>
                <p>
                  Challenges techniques pour appliquer les notions
                  dans des environnements contrôlés.
                </p>
                <span class="feature-arrow">↗</span>
              </article>

              <article class="landing-feature">
                <span class="feature-number">03</span>
                <h3>CTF</h3>
                <p>
                  Compétitions et challenges autour du web,
                  de la cryptographie, du forensic et plus encore.
                </p>
                <span class="feature-arrow">↗</span>
              </article>

              <article class="landing-feature">
                <span class="feature-number">04</span>
                <h3>Communauté</h3>
                <p>
                  Travail en équipe, partage de connaissances
                  et activités entre étudiants.
                </p>
                <span class="feature-arrow">↗</span>
              </article>

            </div>

          </section>


          <section class="landing-join">

            <div>
              <span class="section-label">ACCÈS MEMBRE</span>
              <h2>Une plateforme réservée à la communauté.</h2>
              <p>
                L'accès se fait sur invitation afin de conserver
                un espace de travail adapté aux membres du club.
              </p>
            </div>

            <div class="landing-join-steps">

              <div>
                <span>01</span>
                <strong>Invitation</strong>
                <small>Recevez votre invitation individuelle.</small>
              </div>

              <div>
                <span>02</span>
                <strong>Inscription</strong>
                <small>Créez votre compte avec le code reçu.</small>
              </div>

              <div>
                <span>03</span>
                <strong>Validation</strong>
                <small>Votre compte est vérifié par le club.</small>
              </div>

            </div>

          </section>

        </main>


        <footer class="landing-v3-footer">
          <div>
            <strong>${esc(clubName)}</strong>
            <span>École Nationale d'Informatique · Fianarantsoa</span>
          </div>

          <span>Plateforme de cybersécurité</span>
        </footer>

      </div>
    </section>
  `;

  loginB.onclick = () => auth("login");
  loginTop.onclick = () => auth("login");

  if(document.getElementById("regB")){
    regB.onclick = () => auth("register");
  }
}
async function auth(mode){
  el.innerHTML=`<section class="public-shell"><div class="auth-card"><div class="brand">${brandLogo()}<div><strong>${esc(appState.club_name||"Cyber Club")}</strong><small>Espace réservé aux membres</small></div></div><div class="tabs"><button id="tl" class="tab ${mode==="login"?"active":""}">Connexion</button><button id="tr" class="tab ${mode==="register"?"active":""}">Inscription</button></div><div id="ab"></div><button class="btn ghost wide mt" id="homeB">← Retour à l'accueil</button></div></section>`;
  const tl=document.getElementById("tl"),tr=document.getElementById("tr"),ab=document.getElementById("ab"),homeB=document.getElementById("homeB");
  tl.onclick=()=>auth("login");tr.onclick=()=>auth("register");homeB.onclick=landing;
  if(mode==="login"){
    ab.innerHTML=`<form id="lf" class="form"><label>Adresse e-mail</label><input name="email" type="email" autocomplete="email" maxlength="254" required><label>Mot de passe</label><input name="password" type="password" autocomplete="current-password" required><button class="btn primary">Se connecter</button><button type="button" class="btn ghost" id="forgotB">Mot de passe oublié ?</button></form>`;
    const lf=document.getElementById("lf"),forgotB=document.getElementById("forgotB");
    lf.onsubmit=async e=>{e.preventDefault();let btn=e.submitter||e.target.querySelector('button[type="submit"]'),f=new FormData(e.target);if(btn){btn.disabled=true;btn.textContent="Connexion…"}try{let {data,error}=await sb.auth.signInWithPassword({email:f.get("email").trim(),password:f.get("password")});if(error)return toast("❌ "+errFr(error));sess=data.session;if(!sess)return toast("❌ Session de connexion introuvable.");await boot()}catch(err){console.error("Erreur de connexion",err);toast("❌ "+errFr(err))}finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent="Se connecter"}}};
    forgotB.onclick=forgotPassword;
    return;
  }

  let inv=currentInvite();
  const manualGate=(message="")=>{
    ab.innerHTML=`<div class="invite-gate"><div class="invite-icon">▦</div><h2>Inscription sur invitation individuelle</h2>${message?`<div class="warning-box"><strong>⚠ ${esc(message)}</strong></div>`:""}<p>Chaque futur membre reçoit son propre <strong>QR code à usage unique</strong>. Scanne le QR envoyé par l’administrateur pour ouvrir directement ton inscription.</p><div class="notice"><strong>🔐 Sécurité</strong><p>Chaque QR est unique, expire automatiquement et devient définitivement inutilisable dès qu’un compte est créé avec lui.</p></div><button class="btn secondary wide" id="manualInvite">Saisir le code de secours</button><div id="manualBox" class="form mt" hidden><label>Code d'invitation individuel</label><input id="manualCode" maxlength="5" minlength="5" pattern="[A-Za-z2-9]{5}" autocomplete="off" placeholder="ABCDE" style="text-transform:uppercase" required><button class="btn primary" id="useManual" type="button">Utiliser ce code</button></div></div>`;
    const manualInvite=document.getElementById("manualInvite"),manualBox=document.getElementById("manualBox"),manualCode=document.getElementById("manualCode"),useManual=document.getElementById("useManual");
    manualInvite.onclick=()=>{manualBox.hidden=!manualBox.hidden;if(!manualBox.hidden)manualCode.focus()};
    useManual.onclick=()=>{let code=manualCode.value.trim().toUpperCase();if(!/^[A-Z2-9]{5}$/.test(code))return toast("❌ Le code doit contenir exactement 5 caractères.");sessionStorage.setItem("invite",code);history.replaceState({},"",inviteLink(code));auth("register")};manualCode.oninput=()=>{manualCode.value=manualCode.value.toUpperCase().replace(/[^A-Z2-9]/g,"").slice(0,5)};
  };

  if(!inv){manualGate();return}
  ab.innerHTML=`<div class="boot" style="min-height:180px">Vérification de l’invitation…</div>`;
  let {data:check,error:checkError}=await sb.rpc("check_invitation",{p_invite:inv});
  if(checkError||!check?.valid){manualGate(checkError?errFr(checkError):inviteReasonLabel(check?.reason));return}

  sessionStorage.setItem("invite",inv);
  ab.innerHTML=`<div class="invite-ok"><span>✅</span><div><strong>Invitation valide</strong><small>Usage unique • expire le ${esc(fmt(check.expires_at))}</small></div></div><form id="rf" class="form mt"><input name="invite" type="hidden" value="${esc(inv)}"><label>Code d'invitation transmis par le QR</label><input value="${esc(inv)}" readonly aria-readonly="true" style="text-transform:uppercase;font-weight:700;letter-spacing:.18em"><small class="muted">Le code a été rempli automatiquement par le QR. Tu n'as rien à saisir.</small><div class="two"><div><label>Nom complet</label><input name="name" maxlength="80" required></div><div><label>Pseudo</label><input name="username" minlength="3" maxlength="30" pattern="[A-Za-z0-9_.-]+" required></div></div><label>Adresse e-mail</label><input name="email" type="email" maxlength="254" autocomplete="email" required><small class="muted">Cette adresse servira à confirmer ton compte et à te connecter.</small><div class="two"><div><label>Université / établissement</label><input name="university" maxlength="100" required></div><div><label>Niveau d'étude</label><input name="study_level" maxlength="50" placeholder="Ex. L2" required></div></div><div class="two"><div><label>Mot de passe</label><input name="password" type="password" minlength="12" autocomplete="new-password" placeholder="12 caractères minimum" required></div><div><label>Confirmation</label><input name="password2" type="password" minlength="12" autocomplete="new-password" placeholder="Retaper le mot de passe" required></div></div><small class="muted">Utilise une phrase de passe unique d'au moins 12 caractères.</small><button class="btn primary">Terminer mon inscription</button></form>`;
  document.getElementById("rf").onsubmit=register;
}
function forgotPassword(){
  ab.innerHTML=`<form id="fp" class="form"><h3>Réinitialiser le mot de passe</h3><p class="muted">Entre l'adresse e-mail de ton compte. Un lien sécurisé te sera envoyé.</p><input name="email" type="email" maxlength="254" autocomplete="email" required><button class="btn primary">Envoyer le lien</button><button type="button" class="btn ghost" id="backLogin">Retour</button></form>`;
  backLogin.onclick=()=>auth("login");
  fp.onsubmit=async e=>{e.preventDefault();let email=new FormData(e.target).get("email").trim();let {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:appBaseUrl()});if(error)return toast("❌ "+errFr(error));fp.innerHTML=`<div class="notice"><h3>📧 E-mail envoyé</h3><p>Si ce compte existe, un lien de réinitialisation a été envoyé à cette adresse.</p></div>`};
}
function recoveryScreen(){
  el.innerHTML=`<section class="public-shell"><div class="auth-card"><div class="brand">${brandLogo()}<div><strong>${esc(appState.club_name||"Cyber Club")}</strong><small>Réinitialisation sécurisée</small></div></div><form id="recoveryForm" class="form mt"><h2>Nouveau mot de passe</h2><input name="p" type="password" minlength="12" autocomplete="new-password" placeholder="12 caractères minimum" required><input name="p2" type="password" minlength="12" autocomplete="new-password" placeholder="Confirmer" required><button class="btn primary">Enregistrer</button></form></div></section>`;
  recoveryForm.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),p=f.get("p");if(p!==f.get("p2"))return toast("❌ Confirmation différente");let {error}=await sb.auth.updateUser({password:p});if(error)return toast("❌ "+errFr(error));toast("✅ Mot de passe modifié");await sb.auth.signOut();history.replaceState({},"",appBaseUrl());auth("login")};
}
async function register(e){
  e.preventDefault();let f=new FormData(e.target),p=f.get("password"),invite=f.get("invite").trim().toUpperCase(),email=f.get("email").trim().toLowerCase(),btn=e.submitter||e.target.querySelector('button[type="submit"]');
  if(p!==f.get("password2"))return toast("❌ Mots de passe différents.");
  if(String(p).length<12)return toast("❌ Utilise au moins 12 caractères.");
  if(btn){btn.disabled=true;btn.textContent="Vérification…"}
  try{
    let {data:check,error:checkError}=await sb.rpc("check_invitation",{p_invite:invite});
    if(checkError)return toast("❌ "+errFr(checkError));
    if(!check?.valid)return toast("❌ "+inviteReasonLabel(check?.reason));
    sessionStorage.setItem("invite",invite);
    if(btn)btn.textContent="Création du compte…";
    let {data,error}=await sb.auth.signUp({email,password:p,options:{emailRedirectTo:inviteLink(invite),data:{name:f.get("name").trim(),username:f.get("username").trim(),university:f.get("university").trim(),study_level:f.get("study_level").trim(),invite}}});
    if(error)return toast("❌ "+errFr(error));
    sessionStorage.removeItem("invite");
    history.replaceState({},"",appBaseUrl());
    if(data.session){sess=data.session;await boot()}
    else ab.innerHTML=`<div class="notice"><h3>📧 Inscription terminée</h3><p>Un e-mail de confirmation vient de t’être envoyé. Confirme ton adresse e-mail, puis patiente : ton compte restera en attente jusqu’à l’acceptation par l’administrateur.</p><p class="muted">Cette invitation a été consommée lors de la création du compte : le QR code et son code ne peuvent plus être réutilisés.</p></div>`;
  }catch(err){console.error("Erreur inscription",err);toast("❌ "+errFr(err))}
  finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent="Terminer mon inscription"}}
}
async function applyInvite(){let i=currentInvite();if(!i)return false;let {error}=await sb.rpc("apply_membership",{p_invite:i});if(error){toast("❌ "+errFr(error));return false}sessionStorage.removeItem("invite");if(inviteFromUrl())history.replaceState({},"",appBaseUrl());return true}
async function boot(){
  if(!sess)return landing();
  let {data,error}=await sb.from("profiles").select("*").eq("id",sess.user.id).single();
  if(error)return toast("Profil introuvable.");
  me=data;
  // L'invitation est normalement consommée par le trigger au moment de la création du compte.
  // On ne tente apply_membership que pour un ancien compte qui n'est pas encore vérifié.
  if(!me.invite_verified&&currentInvite()){
    let applied=await applyInvite();
    if(applied){let r=await sb.from("profiles").select("*").eq("id",sess.user.id).single();if(!r.error&&r.data)me=r.data}
  }else if(me.invite_verified){
    sessionStorage.removeItem("invite");
    if(inviteFromUrl())history.replaceState({},"",appBaseUrl());
  }
  sb.rpc("touch_last_seen");
  if(appState.maintenance&&me.role!=="admin")return maintenanceScreen();
  if(!me.invite_verified)return inviteScreen();
  if(me.status!=="ACTIVE")return waiting();
  shell();go(page);
}
function maintenanceScreen(){el.innerHTML=`<section class="public-shell"><div class="auth-card"><div class="warning-box"><h2>🛠 Maintenance</h2><p>La plateforme est temporairement fermée par l'administrateur.</p></div><button class="btn ghost wide mt" id="lo">Déconnexion</button></div></section>`;lo.onclick=()=>sb.auth.signOut()}
function inviteScreen(){el.innerHTML=`<section class="public-shell"><div class="auth-card"><div class="warning-box"><h2>Invitation requise</h2><p>Ton compte n'a pas encore reçu d'invitation valide. Rouvre le lien obtenu en scannant le QR code ou saisis le code manuellement ci-dessous.</p></div><form id="iv" class="form mt"><label>Code d'invitation</label><input name="code" maxlength="128" required><button class="btn primary">Valider l'invitation</button></form><button class="btn ghost wide mt" id="lo">Déconnexion</button></div></section>`;iv.onsubmit=async e=>{e.preventDefault();let {error}=await sb.rpc("apply_membership",{p_invite:new FormData(e.target).get("code")});if(error)toast("❌ "+errFr(error));else boot()};lo.onclick=()=>sb.auth.signOut()}
function waiting(){
  el.innerHTML=`<section class="public-shell"><div class="auth-card"><div class="warning-box"><h2>${me.status==="PENDING"?"✅ Inscription terminée":"Compte "+esc(statusLabel(me.status))}</h2><p>${me.status==="PENDING"?"Ton adresse e-mail est validée. Patiente maintenant pendant que l'administrateur accepte ton compte.":"Ton accès n'est pas actif."}</p></div><div class="actions mt"><button class="btn secondary" id="rfsh">Actualiser</button><button class="btn ghost" id="lo">Déconnexion</button></div></div></section>`;
  rfsh.onclick=boot;lo.onclick=()=>sb.auth.signOut();
}
function shell(){
  let sup=["trainer","organizer","admin"].includes(me.role),tr=["trainer","admin"].includes(me.role),org=["organizer","admin"].includes(me.role);
  el.innerHTML=`<div class="layout"><aside class="sidebar"><div class="brand">${brandLogo()}<div><strong>${esc(appState.club_name||"Cyber Club")}</strong><small>${esc(appState.club_tagline||"Plateforme de cybersécurité")}</small></div></div><nav>${nav("dashboard","◈ Tableau de bord")}${nav("courses","▤ Cours")}${nav("training","⚑ Entraînement")}${nav("teams","👥 Équipes")}${nav("ctf","🚩 CTF hebdomadaire")}${nav("archives","🗂 Archives CTF")}${nav("calendar","📅 Calendrier")}${nav("leaderboard","🏆 Classements")}${nav("writeups","📝 Write-ups")}${nav("announcements","📢 Annonces")}${nav("notifications","🔔 Notifications")}${nav("statistics","📊 Statistiques")}${nav("profile","👤 Profil")}${appState.ai_enabled||me.role==="admin"?nav("assistant","🤖 Assistant IA"):""}${sup?nav("supervision","👁 Suivi des membres"):""}${sup?nav("live","📡 CTF en direct"):""}${tr?nav("trainer","🧑‍🏫 Formateur"):""}${org?nav("organizer","🏁 Organisation CTF"):""}${me.role==="admin"?nav("admin","⚙ Administration"):""}</nav><div class="sidebar-bottom"><div class="userbox"><strong>@${esc(me.username)}</strong><small>${esc(me.email)}</small><span class="badge ${rb(me.role)}">${roles[me.role]}</span></div><button class="btn ghost wide" id="logout">Déconnexion</button></div></aside><main class="main"><header class="topbar"><div class="topbar-left"><button id="menu" class="menu-btn">☰</button><strong id="pt">${esc(routeLabels[page]||appState.club_name||"Cyber Club")}</strong></div><span class="badge cyan">⭐ ${me.xp} XP • Niveau ${me.level}</span></header><div id="content" class="content"></div></main></div>`;
  document.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>go(b.dataset.r));logout.onclick=()=>sb.auth.signOut();menu.onclick=()=>document.querySelector(".sidebar").classList.toggle("open");mountCyberBot();refreshUnreadCount();if(notificationPoll)clearInterval(notificationPoll);notificationPoll=setInterval(refreshUnreadCount,45000);
}
async function go(r){page=r;setCyberBotContext({page:r});document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.r===r));document.querySelector(".sidebar")?.classList.remove("open");let c=document.getElementById("content");c.innerHTML=`<div class="boot" style="min-height:280px">Chargement…</div>`;let map={dashboard:dashboard,courses:courses,training:training,teams:teams,ctf:ctf,archives:archives,calendar:calendar,leaderboard:leaderboard,writeups:writeups,announcements:announcements,notifications:notifications,statistics:statistics,profile:profile,assistant:assistant,supervision:supervision,live:live,trainer:trainer,organizer:organizer,admin:admin};pt.textContent=routeLabels[r]||r;try{await (map[r]||dashboard)(c)}catch(e){console.error(e);c.innerHTML=`<div class="card"><h2>Erreur</h2><p>${esc(errFr(e))}</p></div>`}}
async function refreshMe(){let {data}=await sb.from("profiles").select("*").eq("id",me.id).single();if(data)me=data}

async function dashboard(c){
  const now=new Date(),future=new Date(now.getTime()+90*24*60*60*1000);
  let [{data:p},{data:s},{data:a},{data:e},{data:t},{data:cal}]=await Promise.all([
    sb.from("lesson_progress").select("lesson_id").eq("user_id",me.id),
    sb.from("solves").select("points,event_id").eq("user_id",me.id),
    sb.from("announcements").select("*").order("pinned",{ascending:false}).order("created_at",{ascending:false}).limit(3),
    sb.from("ctf_events").select("*").eq("is_open",true).limit(1),
    sb.rpc("get_my_team"),
    sb.rpc("get_calendar_events",{p_from:now.toISOString(),p_to:future.toISOString()})
  ]);
  let active=e?.[0],score=(s||[]).filter(x=>!x.event_id).reduce((x,y)=>x+y.points,0);
  let upcoming=(cal||[]).filter(x=>new Date(x.ends_at||x.starts_at).getTime()>Date.now()).sort((x,y)=>new Date(x.starts_at)-new Date(y.starts_at))[0];
  const nextCard=upcoming?`<div class="card countdown-card"><div class="between"><div><span class="badge cyan">${esc(calendarTypeLabel(upcoming.event_type))}</span><h2>${esc(upcoming.title)}</h2><p>${esc(upcoming.description||"")}</p><small class="muted">${fmt(upcoming.starts_at)}${upcoming.location?` • ${esc(upcoming.location)}`:""}</small></div><div class="countdown-big" data-countdown data-start="${esc(upcoming.starts_at)}" data-end="${esc(upcoming.ends_at||"")}"></div></div><button class="btn secondary mt" id="dashCalendar">Voir le calendrier</button></div>`:`<div class="card"><h2>Prochain événement</h2><p>Aucun événement programmé pour les 90 prochains jours.</p><button class="btn secondary" id="dashCalendar">Voir le calendrier</button></div>`;
  c.innerHTML=`<section class="hero"><span class="badge purple">Bonjour @${esc(me.username)}</span><h1>Prêt à progresser ?</h1><p>Cours, défis, équipes et CTF du club.</p></section><div class="grid cols4">${stat("📚","Leçons",p?.length||0)}${stat("🚩","Résolutions",s?.length||0)}${stat("⭐","Entraînement",score)}${stat("👥","Équipe",t?.team?.name||"Aucune")}</div><div class="mt">${nextCard}</div><div class="grid cols2 mt"><div class="card"><h2>CTF hebdomadaire</h2>${active?`<span class="badge green">OUVERT</span><h3>${esc(active.title)}</h3><button class="btn primary" data-open-event="${active.id}">Voir</button>`:"<p>Aucun CTF ouvert.</p>"}</div><div class="card"><h2>Annonces</h2>${(a||[]).map(x=>`<div class="mini-item"><strong>${x.pinned?"📌 ":""}${esc(x.title)}</strong><p>${esc(x.body)}</p></div>`).join("")||empty("Aucune annonce.")}</div></div>`;
  c.querySelectorAll("[data-open-event]").forEach(b=>b.onclick=()=>openEvent(b.dataset.openEvent));
  c.querySelector("#dashCalendar").onclick=()=>go("calendar");
  bindCountdowns(c);
}
async function courses(c){let [{data:co},{data:l},{data:p}]=await Promise.all([sb.from("courses").select("*").eq("published",true).order("created_at"),sb.from("lessons").select("id,course_id"),sb.from("lesson_progress").select("lesson_id").eq("user_id",me.id)]);cache.courses=co||[];let d=new Set((p||[]).map(x=>x.lesson_id));c.innerHTML=`<section class="hero"><h1>📚 Cours</h1></section><div class="grid cols3">${(co||[]).map(x=>{let ls=(l||[]).filter(z=>z.course_id===x.id),n=ls.filter(z=>d.has(z.id)).length;return `<div class="card course-card"><div class="course-icon">${esc(x.icon)}</div><h3>${esc(x.title)}</h3><span class="badge">${esc(x.level)}</span><p>${n}/${ls.length} leçons</p><div class="progress"><span style="width:${ls.length?n*100/ls.length:0}%"></span></div><button class="btn secondary" data-course="${x.id}">Ouvrir</button></div>`}).join("")}</div>`;c.querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>openCourse(b.dataset.course))}
async function openCourse(id,focusLessonId=null){
  let c=document.getElementById("content"),[{data:co},{data:l},{data:p},{data:q}]=await Promise.all([sb.from("courses").select("*").eq("id",id).single(),sb.from("lessons").select("*").eq("course_id",id).order("position"),sb.from("lesson_progress").select("lesson_id").eq("user_id",me.id),sb.from("quizzes").select("*").eq("course_id",id).maybeSingle()]);
  let d=new Set((p||[]).map(x=>x.lesson_id));setCyberBotContext({page:"course",course:{id:co.id,title:co.title}});
  c.innerHTML=`<button class="btn ghost" id="back">← Retour</button><section class="hero mt"><h1>${esc(co.icon)} ${esc(co.title)}</h1><p>${esc(co.description||"")}</p>${appState.ai_enabled?`<button class="btn secondary" id="askAiCourse">🤖 Demander à CyberBot sur ce cours</button>`:""}</section><div class="card">${(l||[]).map(x=>`<div class="lesson between" data-lesson-id="${x.id}"><div><strong>${esc(x.title)}</strong><p>${esc(x.content||"")}</p>${appState.ai_enabled?`<button class="btn ghost ai-lesson-btn" data-ai-lesson="${x.id}">🤖 Expliquer cette leçon</button>`:""}</div><button class="btn ${d.has(x.id)?"success":"secondary"}" data-l="${x.id}">${d.has(x.id)?"✅":"Valider"}</button></div>`).join("")}</div><div id="quiz" class="mt"></div>`;
  back.onclick=()=>go("courses");
  let cab=c.querySelector("#askAiCourse");if(cab)cab.onclick=()=>showAiModal({page:"course",course:{id:co.id,title:co.title}});
  c.querySelectorAll("[data-ai-lesson]").forEach(b=>b.onclick=()=>{let x=(l||[]).find(z=>z.id===b.dataset.aiLesson);if(x)showAiModal({page:"course",course:{id:co.id,title:co.title},lesson:{id:x.id,title:x.title}})});
  c.querySelectorAll("[data-l]").forEach(b=>b.onclick=async()=>{let {data,error}=await sb.rpc("mark_lesson_complete",{p_lesson:b.dataset.l});if(error)toast("❌ "+errFr(error));else{toast(data.new?`✅ +${data.xp} XP`:"Déjà fait");await refreshMe();openCourse(id,b.dataset.l)}});
  if(q)renderQuiz(document.getElementById("quiz"),q);
  if(focusLessonId)setTimeout(()=>{let n=c.querySelector(`[data-lesson-id="${CSS.escape(String(focusLessonId))}"]`);if(n){n.scrollIntoView({behavior:"smooth",block:"center"});n.style.outline="2px solid rgba(103,217,255,.65)";setTimeout(()=>n.style.outline="",2200)}},120);
}
async function renderQuiz(e,q){let [{data:qs},{data:r}]=await Promise.all([sb.from("quiz_questions").select("*").eq("quiz_id",q.id).order("position"),sb.from("quiz_results").select("*").eq("quiz_id",q.id).eq("user_id",me.id).maybeSingle()]);e.innerHTML=`<div class="card"><h2>${esc(q.title)}</h2>${r?`<p>${r.score}/${r.total} — ${r.passed?"✅ Réussi":"À refaire"}</p>`:""}<form id="qf" class="form">${(qs||[]).map((x,i)=>`<div class="panel"><strong>${i+1}. ${esc(x.question)}</strong>${(x.options||[]).map((o,j)=>`<label><input class="inlinecheck" type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join("")}</div>`).join("")}<button class="btn primary">Envoyer</button></form></div>`;qf.onsubmit=async ev=>{ev.preventDefault();let f=new FormData(ev.target),ans=(qs||[]).map((_,i)=>Number(f.get(`q${i}`))),{data,error}=await sb.rpc("submit_quiz",{p_quiz:q.id,p_answers:ans});if(error)toast("❌ "+errFr(error));else{toast(`${data.passed?"✅":"⚠️"} ${data.score}/${data.total}`);renderQuiz(e,q)}}}

async function challengeList(eventId=null){let {data:ch}=await sb.from("challenges").select("*").eq("published",true).order("base_points");if(!eventId)ch=(ch||[]).filter(x=>x.training_enabled);else{let {data:l}=await sb.from("ctf_event_challenges").select("challenge_id").eq("event_id",eventId),set=new Set((l||[]).map(x=>x.challenge_id));ch=(ch||[]).filter(x=>set.has(x.id))}let {data:s}=await sb.from("solves").select("challenge_id,event_id").eq("user_id",me.id);return (ch||[]).map(x=>({...x,solved:(s||[]).some(z=>z.challenge_id===x.id&&(eventId?z.event_id===eventId:!z.event_id))}))}
const filt=()=>`<div class="filterbar"><input id="search" placeholder="🔎 Rechercher"><select id="cat"><option value="">Toutes les catégories</option>${Object.keys(categoryLabels).map(x=>`<option value="${x}">${categoryLabel(x)}</option>`).join("")}</select><select id="dif"><option value="">Toutes les difficultés</option>${["Easy","Medium","Hard"].map(x=>`<option value="${x}">${difficultyLabel(x)}</option>`).join("")}</select></div>`;
function bindChallenges(c,eventId){c.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>challenge(b.dataset.ch,eventId));let s=c.querySelector("#search"),ca=c.querySelector("#cat"),di=c.querySelector("#dif");if(s)[s,ca,di].forEach(x=>x.addEventListener(x===s?"input":"change",()=>c.querySelectorAll("[data-card]").forEach(k=>k.style.display=(!s.value||k.dataset.title.includes(s.value.toLowerCase()))&&(!ca.value||k.dataset.cat===ca.value)&&(!di.value||k.dataset.dif===di.value)?"":"none")))}
async function training(c){let ch=await challengeList();cache.challenges=ch;c.innerHTML=`<section class="hero"><h1>⚑ Arène d’entraînement</h1><p>Défis pratiques, indices avec pénalité, points dynamiques et fichiers associés.</p></section>${filt()}<div class="grid cols3">${ch.map(x=>`<div class="card challenge-card" data-card data-title="${esc(x.title.toLowerCase())}" data-cat="${esc(x.category)}" data-dif="${esc(x.difficulty)}"><div class="actions"><span class="badge">${esc(categoryLabel(x.category))}</span>${x.dynamic_enabled?'<span class="badge cyan">Dynamique</span>':""}</div><h3>${x.solved?"✅ ":""}${esc(x.title)}</h3><p>${esc(x.description)}</p><div class="between"><strong>${x.base_points} pts</strong><button class="btn primary" data-ch="${x.id}">Ouvrir</button></div></div>`).join("")}</div>`;bindChallenges(c,null)}
async function challenge(id,eventId){
  let [{data:x},{data:files},{data:h},{data:w},{data:s}]=await Promise.all([sb.from("challenges").select("*").eq("id",id).single(),sb.from("challenge_files").select("*").eq("challenge_id",id),sb.from("hint_usage").select("*").eq("user_id",me.id).eq("challenge_id",id),sb.from("writeups").select("*").eq("challenge_id",id).maybeSingle(),eventId?sb.from("solves").select("*").eq("challenge_id",id).eq("event_id",eventId).eq("user_id",me.id).maybeSingle():sb.from("solves").select("*").eq("challenge_id",id).is("event_id",null).eq("user_id",me.id).maybeSingle()]),hu=(h||[]).find(z=>(z.event_id||null)===(eventId||null)),d=document.createElement("div"),lab=safeHttpUrl(x?.lab_url);
  d.className="modalbg";d.innerHTML=`<div class="modal"><div class="modal-head"><h2>${esc(x.title)}</h2><button id="x">✕</button></div><p>${esc(x.description)}</p><div class="actions"><span class="badge">${esc(categoryLabel(x.category))}</span><strong>${x.base_points} pts</strong>${s?`<span class="badge green">✅ ${s.points} pts</span>`:""}</div>${appState.ai_enabled?`<p><button class="btn secondary" id="askAiChallenge">🤖 Demander un indice à l’IA</button></p>`:""}${lab?`<p><a class="btn warning" href="${esc(lab)}" target="_blank" rel="noopener noreferrer">🧪 Ouvrir le laboratoire</a></p>`:""}<div id="files" class="actions mt"></div><div class="panel mt"><h3>💡 Indice</h3>${hu?`<p>${esc(x.hint||"")}</p><span class="badge yellow">-${hu.penalty} pts</span>`:`<button class="btn warning" id="hint">Débloquer</button>`}</div><form id="ff" class="form mt"><input name="flag" maxlength="512" autocomplete="off" required placeholder="${esc(appState.flag_format||"CYBERCLUB{...}")}"><button class="btn primary">Soumettre</button></form>${w&&s?`<div class="panel mt"><h3>📝 ${esc(w.title)}</h3><p>${esc(w.content)}</p></div>`:""}</div>`;
  document.body.appendChild(d);d.querySelector("#x").onclick=()=>d.remove();if(appState.ai_enabled){let ab=d.querySelector("#askAiChallenge");if(ab)ab.onclick=()=>showAiModal({page:eventId?"ctf":"training",event_id:eventId||null,challenge:{title:x.title,category:categoryLabel(x.category),difficulty:difficultyLabel(x.difficulty),description:x.description,hint:hu?x.hint:null}})};
  if(files?.length)d.querySelector("#files").innerHTML=files.map(f=>`<button class="btn secondary" data-file="${esc(f.storage_path)}" data-name="${esc(f.original_name)}">⬇ ${esc(f.original_name)}</button>`).join("");
  d.querySelectorAll("[data-file]").forEach(b=>b.onclick=()=>download(b.dataset.file,b.dataset.name));
  if(!hu)d.querySelector("#hint").onclick=async()=>{let {data,error}=await sb.rpc("use_hint",{p_challenge:id,p_event:eventId});if(error)toast("❌ "+errFr(error));else{toast(`💡 -${data.penalty} pts`);d.remove();challenge(id,eventId)}};
  ff.onsubmit=async e=>{e.preventDefault();let {data,error}=await sb.rpc("submit_flag",{p_challenge:id,p_flag:new FormData(e.target).get("flag"),p_event:eventId});if(error)toast("❌ "+errFr(error));else if(!data.ok)toast("❌ Drapeau incorrect");else{toast(data.new_solve?`✅ +${data.points} pts${data.first_blood?" • Première résolution 🩸":""}`:"Déjà résolu");d.remove();await refreshMe();go(eventId?"ctf":"training")}};
}
async function download(path,name){let {data,error}=await sb.storage.from("challenge-files").download(path);if(error)return toast("❌ "+errFr(error));let u=URL.createObjectURL(data),a=document.createElement("a");a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}

async function teams(c){
  let [{data:mine,error:mineError},{data:all}]=await Promise.all([sb.rpc("get_my_team"),sb.rpc("list_teams")]);
  if(mineError)throw mineError;
  if(mine){
    let isCaptain=Boolean(mine.is_captain||mine.team?.captain_id===me.id);
    c.innerHTML=`<section class="hero"><div class="between"><div><h1>👥 ${esc(mine.team.name)}</h1><p>${esc(mine.team.description||"")}</p></div>${isCaptain?'<span class="badge purple">CAPITAINE</span>':""}</div><div class="team-code-box mt"><div><small class="muted">Code d’invitation de l’équipe</small><code>${esc(mine.team.join_code)}</code></div><button class="btn primary" id="copyTeamCode">📋 Copier le code</button></div></section>
    <div class="card"><div class="between"><h2>Membres</h2><span class="badge">${(mine.members||[]).length} membre(s)</span></div>${(mine.members||[]).map(x=>`<div class="lesson between"><span><strong>@${esc(x.username)}</strong>${x.is_captain?' <span class="badge purple">Capitaine</span>':""}<br><small class="muted">${esc(x.name)}</small></span><span class="actions"><span>${x.xp} XP • Niv. ${x.level}</span>${isCaptain&&!x.is_captain?`<button class="btn danger" data-remove-member="${x.id}">Retirer</button>`:""}</span></div>`).join("")}</div>
    ${isCaptain?`<div class="card mt"><h2>➕ Ajouter un membre</h2><p class="muted">Recherche un membre actif par pseudo ou nom. Il doit ne faire partie d’aucune autre équipe.</p><form id="memberSearch" class="form"><div class="two"><input name="q" maxlength="60" placeholder="Pseudo ou nom"><button class="btn secondary">Rechercher</button></div></form><div id="teamCandidates" class="mt"></div></div>`:""}
    <button class="btn danger mt" id="leave">Quitter l’équipe</button>`;

    copyTeamCode.onclick=async()=>toast(await copyText(mine.team.join_code)?"✅ Code d’équipe copié":"❌ Impossible de copier le code");
    leave.onclick=async()=>{if(!confirm(isCaptain?"Quitter/supprimer l’équipe ? Si d’autres membres sont présents, le capitaine ne peut pas quitter.":"Quitter cette équipe ?"))return;let {error}=await sb.rpc("leave_team");if(error)toast("❌ "+errFr(error));else teams(c)};

    if(isCaptain){
      const box=c.querySelector("#teamCandidates");
      const renderCandidates=async(q="")=>{
        box.innerHTML='<div class="muted">Recherche…</div>';
        let {data,error}=await sb.rpc("list_team_candidates",{p_query:q});
        if(error){box.innerHTML=`<div class="notice">❌ ${esc(errFr(error))}</div>`;return}
        box.innerHTML=(data||[]).length?(data||[]).map(x=>`<div class="lesson between"><span><strong>@${esc(x.username)}</strong><br><small class="muted">${esc(x.name)} • ${x.xp} XP • Niv. ${x.level}</small></span><button class="btn primary" data-add-member="${x.id}">Ajouter</button></div>`).join(""):empty("Aucun membre disponible.");
        box.querySelectorAll("[data-add-member]").forEach(b=>b.onclick=async()=>{b.disabled=true;let {error}=await sb.rpc("captain_add_team_member",{p_user:b.dataset.addMember});toast(error?"❌ "+errFr(error):"✅ Membre ajouté à l’équipe");if(!error)teams(c);else b.disabled=false});
      };
      await renderCandidates("");
      memberSearch.onsubmit=e=>{e.preventDefault();renderCandidates(new FormData(e.target).get("q")||"")};
      c.querySelectorAll("[data-remove-member]").forEach(b=>b.onclick=async()=>{if(!confirm("Retirer ce membre de l’équipe ?"))return;let {error}=await sb.rpc("captain_remove_team_member",{p_user:b.dataset.removeMember});toast(error?"❌ "+errFr(error):"✅ Membre retiré");if(!error)teams(c)});
    }
  }else{
    c.innerHTML=`<section class="hero"><h1>👥 Équipes</h1></section><div class="grid cols2"><form id="ct" class="card form"><h2>Créer</h2><input name="name" minlength="2" maxlength="60" required placeholder="Nom équipe"><textarea name="description" maxlength="500" placeholder="Description"></textarea><button class="btn primary">Créer</button></form><form id="jt" class="card form"><h2>Rejoindre</h2><input name="code" maxlength="32" autocomplete="off" required placeholder="Code équipe"><button class="btn secondary">Rejoindre</button></form></div><div class="card mt">${(all||[]).map(x=>`<div class="lesson"><strong>${esc(x.name)}</strong><p>${esc(x.description||"")}</p></div>`).join("")||empty("Aucune équipe.")}</div>`;
    ct.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),{data,error}=await sb.rpc("create_team",{p_name:f.get("name"),p_description:f.get("description")});if(error)toast("❌ "+errFr(error));else{toast("✅ Équipe créée");teams(c)}};
    jt.onsubmit=async e=>{e.preventDefault();let {error}=await sb.rpc("join_team",{p_code:new FormData(e.target).get("code")});if(error)toast("❌ "+errFr(error));else teams(c)}
  }
}

async function ctf(c){
  let [{data:e},{data:r}]=await Promise.all([sb.from("ctf_events").select("*,seasons(title)").order("starts_at",{ascending:false}),sb.from("ctf_registrations").select("event_id").eq("user_id",me.id)]);cache.events=e||[];let set=new Set((r||[]).map(x=>x.event_id));
  c.innerHTML=`<section class="hero"><h1>🚩 CTF hebdomadaires</h1></section><div class="grid cols2">${(e||[]).map(x=>{let ended=Date.now()>new Date(x.ends_at).getTime(),canReg=!set.has(x.id)&&!ended;return `<div class="card"><div class="between"><h2>${esc(x.title)}</h2><span class="badge ${x.is_open?"green":"red"}">${x.is_open?"OUVERT":ended?"TERMINÉ":"FERMÉ"}</span></div><p>${esc(x.description||"")}</p><small class="muted">${fmt(x.starts_at)} → ${fmt(x.ends_at)} • ${esc(x.seasons?.title||"Sans saison")}</small><div class="actions mt">${set.has(x.id)?'<span class="badge cyan">✅ Inscrit</span>':canReg?`<button class="btn primary" data-reg="${x.id}">S'inscrire</button>`:""}<button class="btn secondary" data-event="${x.id}">Voir</button></div></div>`}).join("")}</div>`;
  c.querySelectorAll("[data-reg]").forEach(b=>b.onclick=async()=>{let {error}=await sb.rpc("register_ctf",{p_event:b.dataset.reg});if(error)toast("❌ "+errFr(error));else ctf(c)});c.querySelectorAll("[data-event]").forEach(b=>b.onclick=()=>openEvent(b.dataset.event));
}
async function openEvent(id){
  let e=cache.events.find(x=>x.id===id)||(await sb.from("ctf_events").select("*").eq("id",id).single()).data;
  let c=document.getElementById("content");
  if(!e){c.innerHTML=empty("CTF introuvable.");return}
  const now=Date.now(),start=new Date(e.starts_at).getTime(),end=new Date(e.ends_at).getTime();
  const live=Boolean(e.is_open)&&now>=start&&now<=end;
  const canPreview=me?.role==="admin"||me?.role==="trainer"||(me?.role==="organizer"&&e.created_by===me.id);
  if(!live&&!canPreview){
    const ended=Number.isFinite(end)&&now>end;
    const title=ended?"Cette compétition est terminée":"La compétition n’est pas encore ouverte";
    const text=ended?"Les défis ne sont plus accessibles depuis la page de compétition. Consulte les Archives CTF lorsqu’elles sont disponibles.":"Les défis seront révélés uniquement lorsque l’organisateur ouvrira officiellement le CTF et que l’heure de début sera atteinte.";
    c.innerHTML=`<button class="btn ghost" id="back">← CTF</button><section class="hero mt"><span class="badge ${ended?"red":"yellow"}">${ended?"TERMINÉ":"EN ATTENTE"}</span><h1>${esc(e.title)}</h1><p>${esc(e.description||"")}</p></section><div class="card"><h2>${title}</h2><p>${text}</p><small class="muted">${fmt(e.starts_at)} → ${fmt(e.ends_at)}</small></div>`;
    c.querySelector("#back").onclick=()=>go("ctf");
    return;
  }
  let ch=await challengeList(id);
  const preview=!live&&canPreview;
  c.innerHTML=`<button class="btn ghost" id="back">← CTF</button><section class="hero mt"><div class="between"><div><h1>${esc(e.title)}</h1><p>${esc(e.description||"")}</p></div>${preview?'<span class="badge yellow">APERÇU ORGANISATION</span>':'<span class="badge green">OUVERT</span>'}</div></section>${preview?'<div class="notice"><strong>Aperçu privé</strong><p>Ces défis sont visibles pour toi parce que tu gères ou supervises le CTF. Les membres ne les verront qu’après l’ouverture officielle.</p></div>':""}${filt()}<div class="grid cols3">${ch.map(x=>`<div class="card challenge-card" data-card data-title="${esc(x.title.toLowerCase())}" data-cat="${esc(x.category)}" data-dif="${esc(x.difficulty)}"><span class="badge">${esc(categoryLabel(x.category))}</span><h3>${x.solved?"✅ ":""}${esc(x.title)}</h3><p>${esc(x.description)}</p><button class="btn primary" data-ch="${x.id}">Ouvrir</button></div>`).join("")||empty("Aucun défi dans ce CTF.")}</div>`;
  c.querySelector("#back").onclick=()=>go("ctf");
  bindChallenges(c,id)
}

async function archives(c){
  let {data,error}=await sb.rpc("get_ctf_archives");
  if(error)throw error;
  let rows=data||[];
  c.innerHTML=`<section class="hero"><h1>🗂 Archives CTF</h1><p>Retrouve les compétitions terminées, leur classement final, les défis et les premières résolutions.</p></section>
  <div class="grid cols2">${rows.map(x=>`<div class="card"><div class="between"><div><span class="badge red">TERMINÉ</span><h2>${esc(x.title)}</h2></div><span class="badge">${esc(x.season_title||"Sans saison")}</span></div><p>${esc(x.description||"")}</p><small class="muted">${fmt(x.starts_at)} → ${fmt(x.ends_at)}</small><div class="grid cols4 mt">${stat("🚩","Défis",x.challenge_count)}${stat("👥","Participants",x.participant_count)}${stat("✅","Résolutions",x.solve_count)}${stat("🏆","Vainqueur",x.leaderboard_visible&&x.winner_username?"@"+x.winner_username:"—")}</div>${!x.leaderboard_visible?'<div class="notice mt"><strong>Classement masqué</strong><p>Le Formateur ou l’Admin a retiré ce classement de l’affichage public.</p></div>':""}<button class="btn primary mt" data-archive="${x.event_id}">Voir l’archive</button></div>`).join("")||empty("Aucun CTF archivé pour le moment.")}</div>`;
  c.querySelectorAll("[data-archive]").forEach(b=>b.onclick=()=>openArchive(b.dataset.archive));
}

async function openArchive(id){
  let {data,error}=await sb.rpc("get_ctf_archive",{p_event:id});
  if(error)return toast("❌ "+errFr(error));
  let c=document.getElementById("content"),ev=data?.event||{},st=data?.stats||{},lb=data?.leaderboard||[],ch=data?.challenges||[],top=lb.slice(0,3);
  const podium=top.length?`<div class="grid cols3 mt">${top.map((x,i)=>`<div class="card"><span class="badge ${i===0?"yellow":i===1?"cyan":"purple"}">${i===0?"1er":i===1?"2e":"3e"}</span><h2>@${esc(x.username)}</h2><p><strong>${esc(x.score)} pts</strong> • ${esc(x.solves)} défi(s)</p></div>`).join("")}</div>`:"";
  const ranking=ev.leaderboard_visible?table("Classement final",["#","Pseudo","Résolus","Score","XP"],lb.map(x=>[x.rank,"@"+x.username,x.solves,x.score,x.xp])):`<div class="card mt"><h2>Classement final</h2><p>Ce classement a été masqué manuellement par le Formateur ou l’Admin.</p></div>`;
  c.innerHTML=`<button class="btn ghost" id="backArchives">← Archives CTF</button><section class="hero mt"><div class="between"><div><span class="badge red">ARCHIVE</span><h1>${esc(ev.title||"CTF")}</h1><p>${esc(ev.description||"")}</p></div><span class="badge">${esc(ev.season_title||"Sans saison")}</span></div><small class="muted">${fmt(ev.starts_at)} → ${fmt(ev.ends_at)}</small></section><div class="grid cols4">${stat("🚩","Défis",st.challenges||0)}${stat("👥","Participants",st.participants||0)}${stat("✅","Résolutions",st.solves||0)}${stat("🩸","Défis résolus",st.first_solves||0)}</div>${podium}${ranking}<div class="card mt"><h2>Défis de la compétition</h2>${ch.map(x=>`<div class="lesson between"><div><span class="badge">${esc(categoryLabel(x.category))}</span> <span class="badge">${esc(difficultyLabel(x.difficulty))}</span><strong> ${esc(x.title)}</strong><br><small class="muted">${esc(x.solves)} résolution(s)${x.first_username?` • Première résolution : @${esc(x.first_username)} — ${fmt(x.first_solved_at)}`:" • Aucune résolution"}</small></div><span class="actions">${x.writeup_available?`<button class="btn secondary" data-archive-writeup="${x.id}">Voir le Write-up</button>`:'<span class="badge">Write-up verrouillé</span>'}</span></div>`).join("")||empty("Aucun défi dans cette archive.")}</div>`;
  c.querySelector("#backArchives").onclick=()=>go("archives");
  c.querySelectorAll("[data-archive-writeup]").forEach(b=>b.onclick=()=>archiveWriteup(b.dataset.archiveWriteup));
}

async function archiveWriteup(challengeId){
  let {data,error}=await sb.from("writeups").select("title,content,challenges(title,category)").eq("challenge_id",challengeId).maybeSingle();
  if(error||!data)return toast("❌ Write-up indisponible ou encore verrouillé.");
  let d=document.createElement("div");d.className="modalbg";d.innerHTML=`<div class="modal"><div class="modal-head"><div><span class="badge">${esc(categoryLabel(data.challenges?.category||""))}</span><h2>${esc(data.title||data.challenges?.title||"Write-up")}</h2></div><button id="x">✕</button></div><div class="panel mt"><p>${esc(data.content||"")}</p></div></div>`;document.body.appendChild(d);d.querySelector("#x").onclick=()=>d.remove();d.onclick=e=>{if(e.target===d)d.remove()};
}


async function calendar(c){
  const now=new Date(),from=new Date(now.getTime()-30*24*60*60*1000),to=new Date(now.getTime()+180*24*60*60*1000);
  let {data:events,error}=await sb.rpc("get_calendar_events",{p_from:from.toISOString(),p_to:to.toISOString()});
  if(error)throw error;
  events=(events||[]).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
  const upcoming=events.filter(x=>new Date(x.ends_at||x.starts_at).getTime()>Date.now());
  const recent=events.filter(x=>new Date(x.ends_at||x.starts_at).getTime()<=Date.now()).reverse().slice(0,15);
  const canManage=["trainer","admin"].includes(me.role);
  const renderItem=x=>`<div class="calendar-item"><div class="calendar-date"><strong>${new Date(x.starts_at).toLocaleDateString("fr-FR",{day:"2-digit",month:"short"})}</strong><small>${new Date(x.starts_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}</small></div><div class="calendar-body"><div class="actions"><span class="badge ${x.event_type==="CTF"?"red":"cyan"}">${esc(calendarTypeLabel(x.event_type))}</span>${x.is_open?'<span class="badge green">EN COURS</span>':""}</div><h3>${esc(x.title)}</h3><p>${esc(x.description||"")}</p><small class="muted">${fmt(x.starts_at)} → ${fmt(x.ends_at)}${x.location?` • ${esc(x.location)}`:""}</small>${new Date(x.ends_at||x.starts_at).getTime()>Date.now()?`<div class="countdown-inline" data-countdown data-start="${esc(x.starts_at)}" data-end="${esc(x.ends_at||"")}"></div>`:""}</div><div class="calendar-actions">${x.source==="CTF"?`<button class="btn secondary" data-calendar-ctf="${x.event_id}">Voir le CTF</button>`:(canManage&&x.can_manage?`<button class="btn ghost" data-calendar-edit="${x.event_id}">Modifier</button><button class="btn danger" data-calendar-delete="${x.event_id}">Supprimer</button>`:"")}</div></div>`;
  const manage=canManage?`<form id="calendarForm" class="card form mt"><div class="between"><div><h2>Ajouter un événement du club</h2><p class="muted">Les CTF créés par l’Organisateur apparaissent automatiquement dans le calendrier.</p></div><button type="button" class="btn ghost" id="calendarReset" hidden>Annuler la modification</button></div><input type="hidden" name="id"><div class="two"><select name="event_type"><option value="TRAINING">Formation</option><option value="WORKSHOP">Atelier</option><option value="MEETING">Réunion</option><option value="OTHER">Autre</option></select><input name="title" maxlength="150" required placeholder="Titre de l'événement"></div><textarea name="description" maxlength="3000" placeholder="Description"></textarea><div class="two"><div><label>Début</label><input name="start" type="datetime-local" required></div><div><label>Fin</label><input name="end" type="datetime-local" required></div></div><input name="location" maxlength="200" placeholder="Lieu ou lien (facultatif)"><button class="btn primary">Enregistrer l'événement</button></form>`:"";
  c.innerHTML=`<section class="hero"><h1>📅 Calendrier du Cyber Club</h1><p>CTF hebdomadaires, formations, ateliers et réunions du club.</p></section>${upcoming[0]?`<div class="card countdown-card"><span class="badge purple">PROCHAIN ÉVÉNEMENT</span><h2>${esc(upcoming[0].title)}</h2><div class="countdown-big" data-countdown data-start="${esc(upcoming[0].starts_at)}" data-end="${esc(upcoming[0].ends_at||"")}"></div><small class="muted">${fmt(upcoming[0].starts_at)}${upcoming[0].location?` • ${esc(upcoming[0].location)}`:""}</small></div>`:""}<div class="card mt"><h2>À venir</h2><div class="calendar-list">${upcoming.map(renderItem).join("")||empty("Aucun événement à venir.")}</div></div>${manage}<div class="card mt"><h2>Événements récents</h2><div class="calendar-list">${recent.map(renderItem).join("")||empty("Aucun événement récent.")}</div></div>`;
  bindCountdowns(c);
  c.querySelectorAll("[data-calendar-ctf]").forEach(b=>b.onclick=()=>openEvent(b.dataset.calendarCtf));
  if(canManage){
    const form=c.querySelector("#calendarForm"),reset=c.querySelector("#calendarReset");
    const clearForm=()=>{form.reset();form.elements.id.value="";reset.hidden=true;form.querySelector('button[type="submit"]').textContent="Enregistrer l'événement"};
    reset.onclick=clearForm;
    form.onsubmit=async e=>{e.preventDefault();let f=new FormData(form),start=new Date(f.get("start")),end=new Date(f.get("end"));if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)return toast("❌ La date de fin doit être après le début.");let {error}=await sb.rpc("save_calendar_event",{p_id:f.get("id")||null,p_title:f.get("title"),p_description:f.get("description"),p_event_type:f.get("event_type"),p_start:start.toISOString(),p_end:end.toISOString(),p_location:f.get("location")});toast(error?"❌ "+errFr(error):"✅ Événement enregistré");if(!error)calendar(c)};
    c.querySelectorAll("[data-calendar-edit]").forEach(b=>b.onclick=()=>{let x=events.find(z=>z.event_id===b.dataset.calendarEdit&&z.source==="CLUB");if(!x)return;form.elements.id.value=x.event_id;form.elements.event_type.value=x.event_type;form.elements.title.value=x.title||"";form.elements.description.value=x.description||"";form.elements.location.value=x.location||"";const local=v=>{let d=new Date(v),off=d.getTimezoneOffset();return new Date(d.getTime()-off*60000).toISOString().slice(0,16)};form.elements.start.value=local(x.starts_at);form.elements.end.value=local(x.ends_at);reset.hidden=false;form.querySelector('button[type="submit"]').textContent="Enregistrer les modifications";form.scrollIntoView({behavior:"smooth",block:"center"})});
    c.querySelectorAll("[data-calendar-delete]").forEach(b=>b.onclick=async()=>{if(!confirm("Supprimer cet événement du calendrier ?"))return;let {error}=await sb.rpc("delete_calendar_event",{p_id:b.dataset.calendarDelete});toast(error?"❌ "+errFr(error):"✅ Événement supprimé");if(!error)calendar(c)});
  }
}

async function leaderboard(c){
  let [{data:t},{data:s},{data:events}]=await Promise.all([
    sb.rpc("get_leaderboard",{p_mode:"training",p_event:null,p_season:null}),
    sb.from("seasons").select("*").eq("is_active",true).limit(1),
    sb.from("ctf_events").select("id,title,is_open,starts_at,ends_at,leaderboard_visible").eq("leaderboard_visible",true).order("starts_at",{ascending:false}).limit(30)
  ]),sr=[];
  if(s?.[0])sr=(await sb.rpc("get_leaderboard",{p_mode:"season",p_event:null,p_season:s[0].id})).data||[];
  let lt=(title,r)=>table(title,["#","Pseudo","Résolus","Score","XP"],r.map((x,i)=>[i+1,`@${x.username}`,x.solves,x.score,x.xp]));
  c.innerHTML=`<section class="hero"><h1>🏆 Classements</h1><p>Seul le pseudo est public. Fermer un CTF hebdomadaire ne supprime plus son classement.</p></section>${lt("Entraînement",t||[])}${s?.[0]?lt("🏅 "+s[0].title,sr):""}<div class="card mt"><h2>🚩 CTF hebdomadaires</h2><select id="lbEvent"><option value="">Choisir un CTF</option>${(events||[]).map(x=>`<option value="${x.id}">${esc(x.title)} ${x.is_open?"🟢":"🔒"}</option>`).join("")}</select></div><div id="lbEventBox"></div>`;
  async function loadEvent(){if(!lbEvent.value){lbEventBox.innerHTML="";return}let ev=(events||[]).find(x=>x.id===lbEvent.value),{data,error}=await sb.rpc("get_leaderboard",{p_mode:"event",p_event:lbEvent.value,p_season:null});if(error)return toast("❌ "+errFr(error));lbEventBox.innerHTML=lt(`🚩 ${ev?.title||"CTF"}`,data||[])}
  lbEvent.onchange=loadEvent;if(events?.length){lbEvent.value=events[0].id;loadEvent()}
}
async function writeups(c){let {data}=await sb.from("writeups").select("*,challenges(title,category)").order("title");c.innerHTML=`<section class="hero"><h1>📝 Write-ups</h1></section><div class="grid cols2">${(data||[]).map(x=>`<div class="card"><span class="badge">${esc(x.challenges?.category||"")}</span><h3>${esc(x.challenges?.title||x.title)}</h3><p>${esc(x.content)}</p></div>`).join("")||empty("Aucun write-up débloqué.")}</div>`}
async function announcements(c){let {data}=await sb.from("announcements").select("*").order("pinned",{ascending:false}).order("created_at",{ascending:false});c.innerHTML=`<section class="hero"><h1>📢 Annonces</h1></section><div class="grid cols2">${(data||[]).map(x=>`<div class="card"><h2>${x.pinned?"📌 ":""}${esc(x.title)}</h2><p>${esc(x.body)}</p><small class="muted">${fmt(x.created_at)}</small></div>`).join("")}</div>`}
function ensureNotificationStyles(){
  if(document.getElementById("notificationStyles"))return;
  let st=document.createElement("style");st.id="notificationStyles";st.textContent=`
  .notif-counter{margin-left:auto;min-width:22px;height:22px;padding:0 6px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;background:#e5484d;color:#fff}
  .notif-toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:14px}.notif-filters{display:flex;gap:8px;flex-wrap:wrap}
  .notif-item{border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:14px;margin:10px 0;background:rgba(255,255,255,.025)}.notif-item.unread{border-color:rgba(92,200,255,.42);background:rgba(92,200,255,.06)}
  .notif-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.notif-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.notif-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.notif-category{font-size:11px;text-transform:uppercase;letter-spacing:.04em}
  @media(max-width:700px){.notif-toolbar,.notif-head{align-items:stretch;flex-direction:column}}
  `;document.head.appendChild(st)
}
async function refreshUnreadCount(){
  if(!sb||!me?.id)return;
  let {data,error}=await sb.rpc("get_notification_summary");if(error)return;
  let btn=document.querySelector('[data-r="notifications"]');if(!btn)return;
  btn.querySelector(".notif-counter")?.remove();let n=Number(data?.unread||0);if(n>0){let sp=document.createElement("span");sp.className="notif-counter";sp.textContent=n>99?"99+":String(n);btn.appendChild(sp)}
}
const notifCategoryLabel=v=>({CTF:"CTF",BADGE:"Badge",CALENDAR:"Calendrier",ACCOUNT:"Compte",ANNOUNCEMENT:"Annonce",SYSTEM:"Système"}[v]||"Système");
async function notifications(c){
  ensureNotificationStyles();
  let mode="all";
  async function render(){
    let q=sb.from("notifications").select("id,title,body,is_read,created_at,category,action_route,meta").eq("user_id",me.id).order("created_at",{ascending:false}).limit(250);
    if(mode==="unread")q=q.eq("is_read",false);
    let {data,error}=await q;if(error){c.innerHTML=`<div class="card"><h2>Notifications indisponibles</h2><p>${esc(errFr(error))}</p></div>`;return}
    let rows=data||[];
    c.innerHTML=`<section class="hero"><h1>🔔 Notifications</h1><p>Retrouve les alertes du club, des CTF, des badges et du calendrier.</p></section>
    <div class="card"><div class="notif-toolbar"><div class="notif-filters"><button class="btn ${mode==="all"?"primary":"ghost"}" id="nfAll">Toutes</button><button class="btn ${mode==="unread"?"primary":"ghost"}" id="nfUnread">Non lues</button></div><div class="actions"><button class="btn secondary" id="nfReadAll">Tout marquer comme lu</button><button class="btn ghost" id="nfClear">Supprimer les lues</button></div></div>
    <div id="notifList">${rows.length?rows.map(x=>`<div class="notif-item ${x.is_read?"":"unread"}" data-nid="${esc(x.id)}"><div class="notif-head"><div><div class="notif-title"><strong>${esc(x.title)}</strong><span class="badge notif-category">${esc(notifCategoryLabel(x.category))}</span>${x.is_read?"":'<span class="badge cyan">Nouveau</span>'}</div><p>${esc(x.body)}</p><small class="muted">${fmt(x.created_at)}</small></div></div><div class="notif-actions">${!x.is_read?`<button class="btn ghost n-read" data-id="${esc(x.id)}">Marquer comme lue</button>`:""}${x.action_route&&routeLabels[x.action_route]?`<button class="btn secondary n-open" data-route="${esc(x.action_route)}" data-id="${esc(x.id)}">Ouvrir</button>`:""}<button class="btn ghost n-del" data-id="${esc(x.id)}">Supprimer</button></div></div>`).join(""):empty(mode==="unread"?"Aucune notification non lue.":"Aucune notification.")}</div></div>`;
    nfAll.onclick=()=>{mode="all";render()};nfUnread.onclick=()=>{mode="unread";render()};
    nfReadAll.onclick=async()=>{let {error}=await sb.rpc("mark_all_notifications_read");if(error)return toast("❌ "+errFr(error));toast("Toutes les notifications sont lues.");await refreshUnreadCount();render()};
    nfClear.onclick=async()=>{if(!confirm("Supprimer toutes les notifications déjà lues ?"))return;let {error}=await sb.rpc("clear_read_notifications");if(error)return toast("❌ "+errFr(error));toast("Notifications lues supprimées.");await refreshUnreadCount();render()};
    c.querySelectorAll(".n-read").forEach(b=>b.onclick=async()=>{let {error}=await sb.rpc("mark_notification_read",{p_id:b.dataset.id});if(error)return toast("❌ "+errFr(error));await refreshUnreadCount();render()});
    c.querySelectorAll(".n-del").forEach(b=>b.onclick=async()=>{let {error}=await sb.rpc("delete_notification",{p_id:b.dataset.id});if(error)return toast("❌ "+errFr(error));await refreshUnreadCount();render()});
    c.querySelectorAll(".n-open").forEach(b=>b.onclick=async()=>{await sb.rpc("mark_notification_read",{p_id:b.dataset.id});await refreshUnreadCount();go(b.dataset.route)});
  }
  await render();
}
function ensureStatsStyles(){
  if(document.getElementById("personalStatsStyles"))return;
  let st=document.createElement("style");st.id="personalStatsStyles";st.textContent=`
  .stats-bars{display:grid;gap:12px}.stats-bar-row{display:grid;grid-template-columns:minmax(115px,1fr) 3fr auto;gap:10px;align-items:center}.stats-bar-track{height:10px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden}.stats-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#5cc8ff,#7b61ff)}
  .week-chart{display:flex;align-items:flex-end;gap:9px;height:190px;padding-top:18px}.week-col{flex:1;min-width:38px;text-align:center}.week-stack{height:135px;display:flex;align-items:flex-end;justify-content:center;gap:2px}.week-seg{width:9px;border-radius:5px 5px 2px 2px;background:#5cc8ff;min-height:2px}.week-seg.lesson{background:#8c72ff}.week-seg.quiz{background:#61d99b}.week-label{font-size:11px;color:var(--muted,#8fa1bd);margin-top:6px}.stats-rank{font-size:34px;font-weight:800}.progress-line{height:8px;background:rgba(255,255,255,.08);border-radius:999px;overflow:hidden;margin-top:7px}.progress-line span{display:block;height:100%;background:linear-gradient(90deg,#61d99b,#5cc8ff)}
  @media(max-width:700px){.stats-bar-row{grid-template-columns:1fr}.week-chart{overflow-x:auto}.week-col{min-width:52px}}
  `;document.head.appendChild(st);
}
async function statistics(c){
  ensureStatsStyles();
  let {data,error}=await sb.rpc("get_my_statistics");
  if(error){c.innerHTML=`<div class="card"><h2>Statistiques indisponibles</h2><p>${esc(errFr(error))}</p></div>`;return}
  let d=data||{},s=d.summary||{},cats=d.categories||[],weeks=d.weekly_activity||[],courses=d.courses||[],ctfs=d.ctf_history||[];
  let maxCat=Math.max(1,...cats.map(x=>Number(x.solves)||0));
  let catHtml=cats.map(x=>`<div class="stats-bar-row"><strong>${esc(categoryLabel(x.category))}</strong><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.max(4,(Number(x.solves)||0)*100/maxCat)}%"></div></div><span>${esc(x.solves)} défis • ${esc(x.points)} pts</span></div>`).join("")||empty("Aucun défi résolu pour le moment.");
  let maxWeek=Math.max(1,...weeks.map(x=>(Number(x.solves)||0)+(Number(x.lessons)||0)+(Number(x.quizzes)||0)));
  let weekHtml=weeks.map(x=>{let total=(+x.solves||0)+(+x.lessons||0)+(+x.quizzes||0),h=Math.max(2,Math.round(total*120/maxWeek));let date=new Date(x.week_start);let label=date.toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit"});return `<div class="week-col"><div class="week-stack" title="${esc(`${x.solves} défis, ${x.lessons} leçons, ${x.quizzes} quiz`)}"><div class="week-seg" style="height:${Math.max(2,h*(+x.solves||0)/Math.max(1,total))}px"></div><div class="week-seg lesson" style="height:${Math.max(2,h*(+x.lessons||0)/Math.max(1,total))}px"></div><div class="week-seg quiz" style="height:${Math.max(2,h*(+x.quizzes||0)/Math.max(1,total))}px"></div></div><div class="week-label">${esc(label)}</div></div>`}).join("");
  let courseHtml=courses.map(x=>`<div class="lesson"><div class="between"><strong>${esc(x.title)}</strong><span>${esc(x.completed)}/${esc(x.total)} • ${esc(x.progress)}%</span></div><div class="progress-line"><span style="width:${Math.max(0,Math.min(100,Number(x.progress)||0))}%"></span></div></div>`).join("")||empty("Aucun cours publié.");
  let best=cats[0];
  c.innerHTML=`<section class="hero"><span class="badge cyan">Progression personnelle</span><h1>📊 Mes statistiques</h1><p>Une vue privée de ta progression pédagogique et de tes performances CTF.</p></section>
  <div class="grid cols4">${stat("⭐","XP",s.xp||0)}${stat("🎯","Niveau",s.level||1)}${stat("🚩","Défis résolus",s.solves||0)}${stat("🏅","Badges",s.badges||0)}</div>
  <div class="grid cols4 mt">${stat("📚","Leçons",`${s.lessons_completed||0}/${s.lessons_total||0}`)}${stat("✅","Quiz réussis",`${s.quizzes_passed||0}/${s.quizzes_attempted||0}`)}${stat("🩸","Premiers sangs",s.first_bloods||0)}${stat("🏆","Victoires CTF",s.ctf_wins||0)}</div>
  <div class="grid cols3 mt"><div class="card"><span class="muted">Rang entraînement</span><div class="stats-rank">#${esc(s.training_rank||"—")}</div><small>${esc(s.training_score||0)} points d'entraînement</small></div><div class="card"><span class="muted">Rang XP global</span><div class="stats-rank">#${esc(s.xp_rank||"—")}</div><small>${esc(s.xp||0)} XP</small></div><div class="card"><span class="muted">Meilleure catégorie</span><div class="stat">${best?esc(categoryLabel(best.category)):"—"}</div><small>${best?`${esc(best.solves)} résolutions • ${esc(best.points)} pts`:"Commence un défi pour obtenir une spécialité."}</small></div></div>
  <div class="grid cols2 mt"><div class="card"><h2>Répartition par catégorie</h2><div class="stats-bars mt">${catHtml}</div></div><div class="card"><h2>Activité — 8 dernières semaines</h2><div class="week-chart">${weekHtml}</div><div class="actions"><span class="badge cyan">Défis</span><span class="badge purple">Leçons</span><span class="badge green">Quiz</span></div></div></div>
  <div class="grid cols2 mt"><div class="card"><h2>Progression dans les cours</h2>${courseHtml}</div><div>${table("Historique CTF",["CTF","Rang","Résolutions","Score"],ctfs.map(x=>[x.title,`#${x.rank}/${x.participants}`,x.solves,x.score]))}</div></div>`;
  setCyberBotContext({page:"statistics",statistics:{summary:s,categories:cats.slice(0,8)}});
}

async function profile(c){
  let [{data:s},{data:p},{data:q},{data:b,error:be}]=await Promise.all([
    sb.from("solves").select("id").eq("user_id",me.id),
    sb.from("lesson_progress").select("lesson_id").eq("user_id",me.id),
    sb.from("quiz_results").select("quiz_id").eq("user_id",me.id).eq("passed",true),
    sb.from("user_badges").select("badge_code,awarded_at,badges(code,name,description,icon,sort_order)").eq("user_id",me.id).order("awarded_at",{ascending:false})
  ]),av=await avatarSignedUrl(me.avatar_path);
  if(be)console.warn("Badges V3.3 non encore disponibles",be.message||be);
  let badgeCards=(b||[]).map(x=>{let z=x.badges||{};return `<div class="lesson"><div class="between"><span><strong>${esc(z.icon||"🏅")} ${esc(z.name||x.badge_code)}</strong><br><small>${esc(z.description||"")}</small></span><small class="muted">${fmt(x.awarded_at)}</small></div></div>`}).join("");
  if(be){let fb=[];if(s?.length)fb.push("🚩 Premier drapeau");if((s?.length||0)>=5)fb.push("🔥 5 défis");if((p?.length||0)>=5)fb.push("📚 Apprenant");if((q?.length||0)>=2)fb.push("✅ Maîtrise des quiz");if(me.xp>=1000)fb.push("⚡ 1000 XP");badgeCards=fb.map(x=>`<span class="badge">${esc(x)}</span>`).join(" ")}
  c.innerHTML=`<section class="hero profile-hero"><div>${av?`<img class="avatar" src="${esc(av)}" alt="Photo de profil">`:`<div class="avatar avatar-fallback">${esc((me.username||"?").slice(0,2).toUpperCase())}</div>`}</div><div><span class="badge ${rb(me.role)}">${roles[me.role]}</span><h1>@${esc(me.username)}</h1><p>${esc(me.email)}</p></div></section><div class="grid cols4">${stat("⭐","XP",me.xp)}${stat("🎯","Niveau",me.level)}${stat("🚩","Résolutions",s?.length||0)}${stat("📚","Leçons",p?.length||0)}</div><div class="card mt"><div class="between"><div><h2>Badges automatiques</h2><p class="muted">Ils sont attribués automatiquement selon ta progression et tes performances.</p></div><span class="badge cyan">${be?"Mode local":(b||[]).length+" obtenu(s)"}</span></div><div class="mt">${badgeCards||empty("Aucun badge débloqué pour le moment.")}</div></div><form id="pf" class="card form mt"><h2>Modifier mon profil</h2><div class="two"><input name="name" maxlength="80" value="${esc(me.name)}" required><input name="username" minlength="3" maxlength="30" pattern="[A-Za-z0-9_.-]+" value="${esc(me.username)}" required></div><div class="two"><input name="university" maxlength="100" value="${esc(me.university||"")}" placeholder="Université"><input name="study_level" maxlength="50" value="${esc(me.study_level||"")}" placeholder="Niveau"></div><label>Photo de profil (JPG/PNG/WEBP, 5 Mo max.)</label><input name="avatar" type="file" accept="image/jpeg,image/png,image/webp"><button class="btn primary">Enregistrer le profil</button></form><form id="pw" class="card form mt"><h2>Changer le mot de passe</h2><input name="p" type="password" minlength="12" autocomplete="new-password" placeholder="12 caractères minimum" required><input name="p2" type="password" minlength="12" autocomplete="new-password" placeholder="Confirmer" required><button class="btn secondary">Modifier</button></form>`;
  pf.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),file=f.get("avatar"),newPath=me.avatar_path||null,oldPath=me.avatar_path||null;
    if(file?.size){if(file.size>5*1024*1024)return toast("❌ Photo trop grande (5 Mo max.)");if(!["image/jpeg","image/png","image/webp"].includes(file.type))return toast("❌ Format photo non autorisé");let ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";newPath=`${me.id}/avatar-${Date.now()}.${ext}`;let up=await sb.storage.from("avatars").upload(newPath,file,{upsert:false,contentType:file.type});if(up.error)return toast("❌ "+errFr(up.error))}
    let {data,error}=await sb.rpc("update_my_profile",{p_name:f.get("name"),p_username:f.get("username"),p_university:f.get("university"),p_study_level:f.get("study_level"),p_avatar_path:newPath});if(error){if(newPath&&newPath!==oldPath)await sb.storage.from("avatars").remove([newPath]);return toast("❌ "+errFr(error))}if(oldPath&&newPath!==oldPath)await sb.storage.from("avatars").remove([oldPath]);me=data||me;toast("✅ Profil modifié");await refreshMe();shell();go("profile")};
  pw.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);if(f.get("p")!==f.get("p2"))return toast("❌ Confirmation différente");let {error}=await sb.auth.updateUser({password:f.get("p")});toast(error?"❌ "+errFr(error):"✅ Mot de passe modifié")};
}

async function askAi(message,context,history=[]){
  let {data,error}=await sb.functions.invoke("cyberclub-ai",{body:{message,context,history}});
  if(error)throw new Error(error.message||"Assistant IA indisponible");
  if(data?.error)throw new Error(data.error);
  return {answer:data?.answer||"",sources:Array.isArray(data?.sources)?data.sources:[]};
}
function showAiModal(context=null){
  context=context||{...cyberBotContext,page:cyberBotContext.page||page};
  let d=document.createElement("div");d.className="modalbg";
  let greeting=context.lesson?.title?`Je vois que tu travailles sur « ${context.lesson.title} ». Pose-moi une question sur cette leçon.`:context.course?.title?`Je peux consulter les leçons publiées de « ${context.course.title} » pour t’aider.`:"Je peux consulter les cours publiés du Cyber Club, t’expliquer une notion ou t’aider à naviguer dans la plateforme.";
  d.innerHTML=`<div class="modal ai-modal"><div class="modal-head"><div><h2>🤖 CyberBot</h2><p class="muted">Assistant pédagogique contextuel du Cyber Club.</p></div><button id="aiClose">✕</button></div><div id="aiChat" class="ai-chat"><div class="ai-msg model">${esc(greeting)}</div></div><form id="aiForm" class="form mt"><textarea name="message" maxlength="4000" required placeholder="Ex. Explique cette leçon, retrouve le cours sur TCP/IP, ou ouvre mon calendrier."></textarea><div class="between"><small class="muted">CyberBot n’accède jamais aux flags secrets ni aux réponses privées.</small><button class="btn primary">Envoyer</button></div></form></div>`;
  document.body.appendChild(d);
  const chat=d.querySelector("#aiChat"),form=d.querySelector("#aiForm"),history=[];
  d.querySelector("#aiClose").onclick=()=>d.remove();d.onclick=e=>{if(e.target===d)d.remove()};
  const add=(role,text,sources=[])=>{let m=document.createElement("div");m.className=`ai-msg ${role}`;m.innerHTML=esc(text).replace(/\n/g,"<br>");if(role==="model"&&sources.length){let box=document.createElement("div");box.className="ai-sources";sources.slice(0,5).forEach(src=>{let b=document.createElement("button");b.type="button";b.className="ai-source";b.textContent=`📘 ${src.course_title} → ${src.lesson_title}`;b.onclick=()=>{d.remove();go("courses").then(()=>openCourse(src.course_id,src.lesson_id))};box.appendChild(b)});m.appendChild(box)}chat.appendChild(m);chat.scrollTop=chat.scrollHeight};
  form.onsubmit=async e=>{e.preventDefault();let fd=new FormData(form),msg=String(fd.get("message")||"").trim();if(!msg)return;add("user",msg);history.push({role:"user",text:msg});form.message.value="";let btn=form.querySelector("button");btn.disabled=true;btn.textContent="Réflexion…";try{let navMsg=await tryCyberBotNavigation(msg,d);if(navMsg){toast("🤖 "+navMsg);return}let res=await askAi(msg,context,history.slice(-8));add("model",res.answer,res.sources);history.push({role:"model",text:res.answer})}catch(err){add("error","❌ "+errFr(err))}finally{if(document.body.contains(btn)){btn.disabled=false;btn.textContent="Envoyer"}}};
}
async function assistant(c){
  c.innerHTML=`<section class="hero"><h1>🤖 Assistant IA</h1><p>CyberBot peut consulter les cours publiés du club, expliquer une leçon, proposer des sources et t’aider à naviguer dans la plateforme. Les flags, secrets et réponses privées ne sont jamais transmis à l’IA.</p></section>${appState.ai_enabled?`<div class="grid cols2"><div class="card"><h2>Assistant Cyber Club</h2><p>Disponible pour les membres actifs.</p><button class="btn primary" id="openAi">Ouvrir l’assistant</button></div><div class="card"><h2>Pendant un CTF</h2><p>${appState.ai_ctf_mode==="disabled"?"L’assistant est désactivé pendant une compétition ouverte.":appState.ai_ctf_mode==="hints"?"Des indices pédagogiques sont autorisés, sans solution finale.":"Questions générales uniquement ; pas d’aide spécifique aux challenges."}</p></div></div>`:`<div class="card"><h2>Assistant désactivé</h2><p>L’administrateur n’a pas encore activé l’assistant IA.</p></div>`}`;
  let b=c.querySelector("#openAi");if(b)b.onclick=()=>showAiModal({page:"assistant"});
}
async function supervision(c){let {data,error}=await sb.rpc("get_supervision_members");if(error)throw error;c.innerHTML=`<section class="hero"><h1>👁 Suivi membres</h1><p>${me.role==="trainer"?"Progression pédagogique":me.role==="organizer"?"Participation CTF":"Vue complète"}</p></section><div class="filterbar"><input id="ms" placeholder="Rechercher un membre"><select id="st"><option value="">Tous les statuts</option><option value="ACTIVE">ACTIF</option><option value="PENDING">EN ATTENTE</option><option value="SUSPENDED">SUSPENDU</option><option value="REJECTED">REFUSÉ</option></select><div></div></div><div class="card tablewrap"><table><thead><tr><th>Membre</th><th>Statut</th><th>XP</th><th>Cours</th><th>Quiz</th><th>Résolutions</th><th>Score</th><th>Tentatives</th><th>Équipe</th><th></th></tr></thead><tbody>${(data||[]).map(x=>`<tr data-m data-name="${esc((x.name+" "+x.email).toLowerCase())}" data-status="${x.status}"><td>${esc(x.name)}<br><small class="muted">${esc(x.email)}</small></td><td>${esc(statusLabel(x.status))}</td><td>${x.xp}</td><td>${x.lessons}</td><td>${x.quiz_passed}</td><td>${x.solves}</td><td>${x.score}</td><td>${x.attempts}</td><td>${esc(x.team_name||"—")}</td><td><button class="btn primary" data-mid="${x.id}">Voir</button></td></tr>`).join("")}</tbody></table></div>`;c.querySelectorAll("[data-mid]").forEach(b=>b.onclick=()=>member(b.dataset.mid));[ms,st].forEach(x=>x.addEventListener(x===ms?"input":"change",()=>c.querySelectorAll("[data-m]").forEach(r=>r.style.display=(!ms.value||r.dataset.name.includes(ms.value.toLowerCase()))&&(!st.value||r.dataset.status===st.value)?"":"none")))}
async function member(id){let {data,error}=await sb.rpc("get_member_supervision",{p_user:id});if(error)return toast("❌ "+errFr(error));let p=data.profile,c=document.getElementById("content"),alerts=[];if(!p.last_seen)alerts.push("Aucune activité.");else if((Date.now()-new Date(p.last_seen))/86400000>14)alerts.push("Inactif depuis plus de 14 jours.");let bad={};(data.attempts||[]).filter(x=>!x.is_correct).forEach(x=>bad[x.title]=(bad[x.title]||0)+1);Object.entries(bad).filter(x=>x[1]>=5).forEach(x=>alerts.push(`${x[1]} drapeaux incorrects sur ${x[0]}`));c.innerHTML=`<button class="btn ghost" id="bk">← Retour</button><section class="hero mt"><h1>${esc(p.name)}</h1><p>${esc(p.email)} • ${p.xp} XP • Niveau ${p.level}</p></section>${alerts.length?`<div class="card"><h2>⚠ Alertes</h2>${alerts.map(x=>`<div class="warning-box mt">${esc(x)}</div>`).join("")}</div>`:""}<div class="actions mt"><button class="btn secondary" id="csv">Rapport CSV</button><button class="btn primary" id="pdf">Rapport PDF</button></div>${data.courses?.length?table("Cours",["Cours","Terminé","Total"],data.courses.map(x=>[x.title,x.completed,x.total])):""}${table("Défis",["Date","Défi","Catégorie","Événement","Points"],(data.solves||[]).map(x=>[fmt(x.solved_at),x.title,categoryLabel(x.category),x.event_title,x.points]))}${table("Tentatives",["Date","Défi","Résultat"],(data.attempts||[]).map(x=>[fmt(x.created_at),x.title,x.is_correct?"Correct":"Incorrect"]))}${table("Activité",["Date","Action","Détail"],(data.activity||[]).map(x=>[fmt(x.created_at),x.action,x.details||""]))}`;bk.onclick=()=>go("supervision");csv.onclick=()=>memberCSV(data);pdf.onclick=()=>memberPDF(data,alerts)}
function memberCSV(d){let r=[["Nom",d.profile.name],["Adresse e-mail",d.profile.email],["XP",d.profile.xp],[],["Défi","Catégorie","Points","Date"],...(d.solves||[]).map(x=>[x.title,categoryLabel(x.category),x.points,x.solved_at])];dl(`rapport-${d.profile.username}.csv`,r.map(x=>x.map(csvSafe).join(",")).join("\n"),"text/csv")}
function memberPDF(d,a){let {jsPDF}=window.jspdf,x=new jsPDF(),y=18;x.setFontSize(18);x.text("Cyber Club — Rapport membre",14,y);y+=10;x.setFontSize(11);[d.profile.name,d.profile.email,`XP ${d.profile.xp} | Niveau ${d.profile.level}`].forEach(t=>{x.text(String(t),14,y);y+=7});a.forEach(t=>{x.text("! "+t,14,y);y+=6});(d.solves||[]).slice(0,30).forEach(z=>{if(y>280){x.addPage();y=18}x.text(`${z.title} - ${z.points} pts`,14,y);y+=5});x.save(`rapport-${d.profile.username}.pdf`)}

async function live(c){
  let {data:e}=await sb.from("ctf_events").select("*").order("starts_at",{ascending:false});
  c.innerHTML=`<section class="hero"><h1>📡 CTF en direct</h1></section><div class="card"><select id="sel"><option value="">Choisir un CTF</option>${(e||[]).map(x=>`<option value="${x.id}">${esc(x.title)} ${x.is_open?"🟢":""}</option>`).join("")}</select></div><div id="la"></div>`;let timer;
  async function load(){if(!sel.value)return;let {data,error}=await sb.rpc("get_live_ctf",{p_event:sel.value});if(error)return toast("❌ "+errFr(error));la.innerHTML=table("Classement",["#","Pseudo","Résolutions","Score"],(data.leaderboard||[]).map((x,i)=>[i+1,`@${x.username}`,x.solves,x.score]))+table("Résolutions récentes",["Pseudo","Défi","Points","Date"],(data.feed||[]).map(x=>[`@${x.username}`,x.title,x.points,fmt(x.solved_at)]))+table("Défis",["Défi","Catégorie","Résolutions","Tentatives","Première résolution"],(data.challenges||[]).map(x=>[x.title,categoryLabel(x.category),x.solves,x.attempts,x.first_blood?`@${x.first_blood}`:"—"]))}
  sel.onchange=()=>{clearInterval(timer);load();if(sel.value)timer=setInterval(()=>page==="live"?load():clearInterval(timer),5000)};
}
async function trainer(c){
  let [{data:co},{data:ch},{data:events}]=await Promise.all([sb.from("courses").select("*").order("created_at",{ascending:false}),sb.from("challenges").select("*").order("created_at",{ascending:false}),sb.from("ctf_events").select("id,title,is_open,leaderboard_visible,starts_at").order("starts_at",{ascending:false}).limit(30)]);cache.courses=co||[];cache.challenges=ch||[];
  c.innerHTML=`<section class="hero"><h1>🧑‍🏫 Formateur</h1><p>Crée les contenus d'entraînement. Les identifiants techniques sont générés automatiquement.</p></section><div class="grid cols2"><form id="cf" class="card form"><h2>Nouveau cours</h2><input name="title" maxlength="120" required placeholder="Titre"><textarea name="description" maxlength="5000" placeholder="Description"></textarea><div class="two"><select name="level"><option>Débutant</option><option>Intermédiaire</option><option>Avancé</option></select><input name="icon" maxlength="8" value="📘"></div><textarea name="lessons" placeholder="Une leçon par ligne"></textarea><button class="btn primary">Créer le cours</button></form><form id="hf" class="card form"><h2>Nouveau défi d'entraînement</h2><p class="muted">Ce défi apparaîtra dans l'Arène d'entraînement. Pour un défi réservé à une compétition, utilise « Organisation CTF → Gérer les défis ».</p><input name="title" maxlength="120" required placeholder="Titre du défi"><div class="two"><select name="category">${["Crypto","Web","Forensics","Steganography","OSINT","Reverse","Pwn","Misc"].map(x=>`<option value="${x}">${categoryLabel(x)}</option>`).join("")}</select><select name="difficulty"><option value="Easy">Facile</option><option value="Medium">Moyen</option><option value="Hard">Difficile</option></select></div><div class="two"><input name="base" type="number" min="1" max="10000" value="100" placeholder="Points"><input name="min" type="number" min="1" max="10000" value="50" placeholder="Points minimum"></div><textarea name="description" maxlength="10000" required placeholder="Description"></textarea><label>Drapeau <small class="muted">Format actuel : ${esc(appState.flag_format||"CYBERCLUB{...}")}</small></label><input name="flag" maxlength="512" autocomplete="off" required placeholder="${esc(appState.flag_format||"CYBERCLUB{...}")}"><input name="hint" maxlength="2000" placeholder="Indice"><input name="lab" type="url" placeholder="URL du laboratoire VPS (https://...)"><label><input class="inlinecheck" name="dynamic" type="checkbox"> Points dynamiques</label><input name="file" type="file"><button class="btn primary">Créer le défi d'entraînement</button></form></div>${table("Cours",["Titre","Niveau","Actions"],(co||[]).map(x=>[x.title,x.level,raw(`<div class="actions"><button class="btn secondary" data-edit-course="${x.id}">Modifier</button><button class="btn danger" data-del-course="${x.id}">Supprimer</button></div>`)]))}${table("Défis",["Titre","Usage","Catégorie","Points","Actions"],(ch||[]).map(x=>[x.title,x.training_enabled?"Entraînement":"CTF uniquement",categoryLabel(x.category),x.base_points,raw(`<div class="actions"><button class="btn secondary" data-edit-ch="${x.id}">Modifier</button><button class="btn danger" data-del-ch="${x.id}">Supprimer</button></div>`)]))}<div class="card mt"><h2>🏆 Classements des CTF hebdomadaires</h2><p class="muted">Fermer un CTF conserve son classement. Retire-le manuellement ici quand tu le souhaites.</p>${(events||[]).map(x=>`<div class="lesson between"><span><strong>${esc(x.title)}</strong><br><small>${x.is_open?"🟢 Ouvert":"🔒 Fermé"}</small></span><button class="btn ${x.leaderboard_visible?"danger":"success"}" data-lbvis="${x.id}" data-visible="${x.leaderboard_visible?"false":"true"}">${x.leaderboard_visible?"Retirer du classement":"Restaurer le classement"}</button></div>`).join("")||empty("Aucun CTF.")}</div><form id="qzf" class="card form mt"><h2>✅ Créer / remplacer un quiz</h2><select name="course">${(co||[]).map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join("")}</select><input name="title" required placeholder="Titre du quiz"><textarea name="questions" required placeholder='Une question JSON par ligne, ex: {"question":"Port HTTP ?","options":["22","80","443"],"answer":1}'></textarea><button class="btn secondary">Enregistrer le quiz</button></form><form id="wf" class="card form mt"><h2>Write-up</h2><select name="challenge">${(ch||[]).map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join("")}</select><input name="title" required><textarea name="content" required></textarea><input name="unlock" type="datetime-local"><button class="btn secondary">Enregistrer</button></form>`;
  cf.onsubmit=saveCourse;hf.onsubmit=saveChallenge;wf.onsubmit=saveWriteup;qzf.onsubmit=saveQuiz;c.querySelectorAll("[data-edit-course]").forEach(b=>b.onclick=()=>editCourse(b.dataset.editCourse));c.querySelectorAll("[data-edit-ch]").forEach(b=>b.onclick=()=>editChallenge(b.dataset.editCh));c.querySelectorAll("[data-del-course]").forEach(b=>b.onclick=()=>del("course",b.dataset.delCourse));c.querySelectorAll("[data-del-ch]").forEach(b=>b.onclick=()=>del("challenge",b.dataset.delCh));c.querySelectorAll("[data-lbvis]").forEach(b=>b.onclick=async()=>{let {error}=await sb.rpc("set_event_leaderboard_visibility",{p_event:b.dataset.lbvis,p_visible:b.dataset.visible==="true"});toast(error?"❌ "+errFr(error):"✅ Classement mis à jour");if(!error)trainer(c)});
}
async function saveCourse(e){e.preventDefault();let f=new FormData(e.target),{error}=await sb.rpc("save_course",{p_id:null,p_title:f.get("title"),p_slug:"",p_description:f.get("description"),p_level:f.get("level"),p_icon:f.get("icon"),p_published:true,p_lessons:f.get("lessons").split("\n").filter(Boolean)});if(error)toast("❌ "+errFr(error));else{toast("✅ Cours créé");go("trainer")}}
async function saveChallenge(e){
  e.preventDefault();let f=new FormData(e.target),lab=f.get("lab");if(lab&&!safeHttpUrl(lab))return toast("❌ URL du laboratoire invalide");
  let {data:id,error}=await sb.rpc("save_challenge",{p_id:null,p_title:f.get("title"),p_slug:"",p_category:f.get("category"),p_difficulty:f.get("difficulty"),p_base_points:Number(f.get("base")),p_min_points:Number(f.get("min")),p_dynamic:f.get("dynamic")==="on",p_description:f.get("description"),p_flag:f.get("flag"),p_hint:f.get("hint"),p_published:true,p_training:true,p_lab_url:lab});if(error)return toast("❌ "+errFr(error));
  let file=f.get("file");if(file?.size){if(file.size>50*1024*1024)return toast("⚠ Défi créé, mais fichier supérieur à 50 Mo non envoyé");let path=`${id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`,up=await sb.storage.from("challenge-files").upload(path,file,{upsert:false});if(!up.error)await sb.from("challenge_files").insert({challenge_id:id,original_name:file.name.slice(0,255),storage_path:path});else toast("⚠ "+errFr(up.error))}toast("✅ Défi d'entraînement créé");go("trainer");
}
async function saveWriteup(e){e.preventDefault();let f=new FormData(e.target),{error}=await sb.rpc("save_writeup",{p_challenge:f.get("challenge"),p_title:f.get("title"),p_content:f.get("content"),p_unlock_after:f.get("unlock")?new Date(f.get("unlock")).toISOString():null});toast(error?"❌ "+errFr(error):"✅ Write-up enregistré")}
async function saveQuiz(e){
  e.preventDefault();let f=new FormData(e.target),items=[];
  try{items=f.get("questions").split("\n").map(x=>x.trim()).filter(Boolean).map(x=>JSON.parse(x))}
  catch(_){return toast("❌ JSON de quiz invalide. Une question JSON par ligne.")}
  if(!items.length)return toast("❌ Ajoute au moins une question.");
  let {error}=await sb.rpc("save_quiz",{p_course:f.get("course"),p_title:f.get("title"),p_questions:items});
  toast(error?"❌ "+errFr(error):"✅ Quiz enregistré")
}
async function editCourse(id){
  let x=cache.courses.find(z=>z.id===id),{data:ls}=await sb.from("lessons").select("*").eq("course_id",id).order("position");
  if(!x)return;let d=document.createElement("div");d.className="modalbg";d.innerHTML=`<div class="modal"><div class="modal-head"><h2>Modifier le cours</h2><button id="cx">✕</button></div><form id="cef" class="form"><input name="title" value="${esc(x.title)}" required><textarea name="description">${esc(x.description||"")}</textarea><div class="two"><select name="level">${["Débutant","Intermédiaire","Avancé"].map(v=>`<option ${x.level===v?"selected":""}>${v}</option>`).join("")}</select><input name="icon" value="${esc(x.icon)}"></div><textarea name="lessons">${(ls||[]).map(v=>esc(v.title)).join("\n")}</textarea><button class="btn primary">Enregistrer</button></form></div>`;document.body.appendChild(d);d.querySelector("#cx").onclick=()=>d.remove();d.querySelector("#cef").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),{error}=await sb.rpc("save_course",{p_id:id,p_title:f.get("title"),p_slug:"",p_description:f.get("description"),p_level:f.get("level"),p_icon:f.get("icon"),p_published:true,p_lessons:f.get("lessons").split("\n").filter(Boolean)});toast(error?"❌ "+errFr(error):"✅ Cours modifié");if(!error){d.remove();go("trainer")}}
}
async function editChallenge(id){
  let x=cache.challenges.find(z=>z.id===id);if(!x)return;let d=document.createElement("div");d.className="modalbg";d.innerHTML=`<div class="modal"><div class="modal-head"><h2>Modifier le défi</h2><button id="cx">✕</button></div><form id="hef" class="form"><input name="title" maxlength="120" value="${esc(x.title)}" required><div class="two"><select name="category">${["Crypto","Web","Forensics","Steganography","OSINT","Reverse","Pwn","Misc"].map(v=>`<option value="${v}" ${x.category===v?"selected":""}>${categoryLabel(v)}</option>`).join("")}</select><select name="difficulty">${["Easy","Medium","Hard"].map(v=>`<option value="${v}" ${x.difficulty===v?"selected":""}>${difficultyLabel(v)}</option>`).join("")}</select></div><div class="two"><input name="base" type="number" min="1" max="10000" value="${x.base_points}"><input name="min" type="number" min="1" max="10000" value="${x.min_points}"></div><textarea name="description" maxlength="10000">${esc(x.description)}</textarea><input name="flag" maxlength="512" autocomplete="off" required placeholder="${esc(appState.flag_format||"CYBERCLUB{...}")}"><small class="muted">Format actuel : ${esc(appState.flag_format||"CYBERCLUB{...}")}</small><input name="hint" maxlength="2000" value="${esc(x.hint||"")}"><input name="lab" type="url" value="${esc(x.lab_url||"")}"><label><input class="inlinecheck" name="dynamic" type="checkbox" ${x.dynamic_enabled?"checked":""}> Dynamique</label><label><input class="inlinecheck" name="training" type="checkbox" ${x.training_enabled?"checked":""}> Disponible à l'entraînement</label><button class="btn primary">Enregistrer</button></form></div>`;
  document.body.appendChild(d);d.querySelector("#cx").onclick=()=>d.remove();d.querySelector("#hef").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),lab=f.get("lab");if(lab&&!safeHttpUrl(lab))return toast("❌ URL du laboratoire invalide");let {error}=await sb.rpc("save_challenge",{p_id:id,p_title:f.get("title"),p_slug:"",p_category:f.get("category"),p_difficulty:f.get("difficulty"),p_base_points:Number(f.get("base")),p_min_points:Number(f.get("min")),p_dynamic:f.get("dynamic")==="on",p_description:f.get("description"),p_flag:f.get("flag"),p_hint:f.get("hint"),p_published:true,p_training:f.get("training")==="on",p_lab_url:lab});toast(error?"❌ "+errFr(error):"✅ Défi modifié");if(!error){d.remove();go("trainer")}};
}
async function del(kind,id){if(!confirm("Supprimer ?"))return;let {error}=await sb.rpc(kind==="course"?"delete_course":"delete_challenge",{p_id:id});toast(error?"❌ "+errFr(error):"✅ Supprimé");if(!error)go("trainer")}

async function organizer(c){
  let [{data:s},{data:e},{data:ch},{data:links}]=await Promise.all([sb.from("seasons").select("*").order("starts_at",{ascending:false}),sb.from("ctf_events").select("*,seasons(title)").order("starts_at",{ascending:false}),sb.from("challenges").select("*").eq("published",true).order("category").order("title"),sb.from("ctf_event_challenges").select("event_id,challenge_id")]);cache.seasons=s||[];cache.challenges=ch||[];let counts={};(links||[]).forEach(x=>counts[x.event_id]=(counts[x.event_id]||0)+1);
  c.innerHTML=`<section class="hero"><h1>🏁 Organisation CTF</h1><p>Crée d'abord la compétition, puis ajoute ses défis depuis le bouton « Gérer les défis ». Les défis créés ici restent réservés au CTF et n'apparaissent pas dans l'entraînement.</p></section><div class="grid cols2"><form id="sf" class="card form"><h2>Nouvelle saison</h2><input name="title" maxlength="120" required placeholder="Nom de la saison"><div class="two"><input name="start" type="datetime-local" required><input name="end" type="datetime-local" required></div><button class="btn secondary">Créer</button></form><div class="card"><h2>Saisons</h2>${(s||[]).map(x=>`<div class="lesson between"><strong>${esc(x.title)}</strong>${x.is_active?'<span class="badge green">ACTIF</span>':`<button class="btn primary" data-season="${x.id}">Activer</button>`}</div>`).join("")}</div></div><div class="grid cols2 mt"><form id="ef" class="card form"><h2>Nouveau CTF hebdomadaire</h2><input name="title" maxlength="120" required placeholder="Ex. Weekly CTF #3 — Web & Crypto"><textarea name="description" maxlength="5000" placeholder="Description (facultatif)"></textarea><select name="season"><option value="">Sans saison</option>${(s||[]).map(x=>`<option value="${x.id}" ${x.is_active?"selected":""}>${esc(x.title)}</option>`).join("")}</select><div class="two"><label>Début<input name="start" type="datetime-local" required></label><label>Fin<input name="end" type="datetime-local" required></label></div><label><input class="inlinecheck" name="team" type="checkbox"> Mode par équipe</label><div class="notice"><strong>💡 Étape suivante</strong><p>Après la création, clique sur <b>Gérer les défis</b> pour créer des défis uniquement pour cette compétition ou réutiliser des défis existants.</p></div><button class="btn primary">Créer le CTF</button></form><div class="card"><h2>Compétitions</h2>${(e||[]).map(x=>`<div class="lesson"><div class="between"><span><strong>${esc(x.title)}</strong><br><small>${esc(x.seasons?.title||"Sans saison")} • ${counts[x.id]||0} défi(s)</small></span><span class="badge ${x.is_open?"green":"red"}">${x.is_open?"OUVERT":"FERMÉ"}</span></div><div class="actions mt"><button class="btn secondary" data-manage="${x.id}">⚙ Gérer les défis</button><button class="btn ${x.is_open?"danger":"success"}" data-toggle="${x.id}" data-o="${x.is_open?"false":"true"}">${x.is_open?"Fermer":"Ouvrir"}</button></div></div>`).join("")||empty("Aucun CTF créé.")}</div></div>`;
  sf.onsubmit=async ev=>{ev.preventDefault();let f=new FormData(ev.target),{error}=await sb.rpc("create_season",{p_title:f.get("title"),p_start:new Date(f.get("start")).toISOString(),p_end:new Date(f.get("end")).toISOString()});toast(error?"❌ "+errFr(error):"✅ Saison créée");if(!error)organizer(c)};
  c.querySelectorAll("[data-season]").forEach(b=>b.onclick=async()=>{let {error}=await sb.rpc("activate_season",{p_id:b.dataset.season});toast(error?"❌ "+errFr(error):"✅ Saison activée");if(!error)organizer(c)});
  ef.onsubmit=async ev=>{ev.preventDefault();let f=new FormData(ev.target),{data:id,error}=await sb.rpc("create_ctf",{p_title:f.get("title"),p_description:f.get("description"),p_start:new Date(f.get("start")).toISOString(),p_end:new Date(f.get("end")).toISOString(),p_team:f.get("team")==="on",p_season:f.get("season")||null,p_challenges:[]});toast(error?"❌ "+errFr(error):"✅ CTF créé. Ajoute maintenant ses défis.");if(!error){await organizer(c);setTimeout(()=>c.querySelector(`[data-manage="${id}"]`)?.click(),50)}};
  c.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=async()=>{let {error}=await sb.rpc("set_ctf_state",{p_event:b.dataset.toggle,p_open:b.dataset.o==="true"});toast(error?"❌ "+errFr(error):"✅ État modifié");if(!error)organizer(c)});
  c.querySelectorAll("[data-manage]").forEach(b=>b.onclick=()=>manageEventChallenges(b.dataset.manage,e||[],ch||[],links||[],c));
}
function manageEventChallenges(eventId,events,challenges,links,parent){
  let ev=events.find(x=>x.id===eventId),selected=new Set(links.filter(x=>x.event_id===eventId).map(x=>x.challenge_id)),d=document.createElement("div");d.className="modalbg";
  d.innerHTML=`<div class="modal"><div class="modal-head"><div><h2>Défis — ${esc(ev?.title||"CTF")}</h2><p class="muted">Crée un défi réservé à ce CTF, ou réutilise un défi déjà existant.</p></div><button id="cx">✕</button></div><div class="actions"><button class="btn primary" id="mcreate">➕ Créer un défi pour ce CTF</button></div><hr class="sep"><h3>Réutiliser / lier des défis existants</h3><input id="msearch" placeholder="🔎 Rechercher"><div class="actions mt"><button class="btn ghost" id="mall">Tout sélectionner</button><button class="btn ghost" id="mnone">Tout retirer</button></div><form id="mform" class="form mt"><div class="panel challenge-picker">${challenges.map(x=>`<label data-mpick data-search="${esc((x.title+" "+x.category).toLowerCase())}"><input class="inlinecheck" type="checkbox" name="challenge" value="${x.id}" ${selected.has(x.id)?"checked":""}> ${esc(x.title)} <small>(${esc(categoryLabel(x.category))} • ${esc(difficultyLabel(x.difficulty))} • ${x.training_enabled?"Entraînement":"CTF uniquement"})</small></label>`).join("")||empty("Aucun défi existant.")}</div><button class="btn secondary">Enregistrer la sélection</button></form></div>`;
  document.body.appendChild(d);d.querySelector("#cx").onclick=()=>d.remove();d.querySelector("#mcreate").onclick=()=>createEventChallenge(eventId,d,parent);msearch.oninput=()=>d.querySelectorAll("[data-mpick]").forEach(x=>x.style.display=x.dataset.search.includes(msearch.value.toLowerCase())?"":"none");mall.onclick=()=>d.querySelectorAll('input[name="challenge"]').forEach(x=>x.checked=true);mnone.onclick=()=>d.querySelectorAll('input[name="challenge"]').forEach(x=>x.checked=false);mform.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),{data,error}=await sb.rpc("set_ctf_challenges",{p_event:eventId,p_challenges:f.getAll("challenge")});toast(error?"❌ "+errFr(error):`✅ ${data} défi(s) enregistrés`);if(!error){d.remove();organizer(parent)}};
}
function createEventChallenge(eventId,manageModal,parent){
  let d=document.createElement("div");d.className="modalbg";d.innerHTML=`<div class="modal"><div class="modal-head"><div><h2>➕ Nouveau défi de compétition</h2><p class="muted">Ce défi sera automatiquement lié à ce CTF et ne sera pas affiché dans l'entraînement.</p></div><button id="cx">✕</button></div><form id="ecf" class="form"><input name="title" maxlength="120" required placeholder="Titre du défi"><div class="two"><select name="category">${["Crypto","Web","Forensics","Steganography","OSINT","Reverse","Pwn","Misc"].map(x=>`<option value="${x}">${categoryLabel(x)}</option>`).join("")}</select><select name="difficulty"><option value="Easy">Facile</option><option value="Medium">Moyen</option><option value="Hard">Difficile</option></select></div><div class="two"><input name="base" type="number" min="1" max="10000" value="100" placeholder="Points"><input name="min" type="number" min="1" max="10000" value="50" placeholder="Points minimum"></div><textarea name="description" maxlength="10000" required placeholder="Description du défi"></textarea><label>Drapeau <small class="muted">${esc(appState.flag_format||"CYBERCLUB{...}")}</small></label><input name="flag" maxlength="512" autocomplete="off" required placeholder="${esc(appState.flag_format||"CYBERCLUB{...}")}"><input name="hint" maxlength="2000" placeholder="Indice (facultatif)"><input name="lab" type="url" placeholder="URL du laboratoire (facultatif)"><label><input class="inlinecheck" name="dynamic" type="checkbox"> Points dynamiques</label><label>Fichier du défi (facultatif, 50 Mo max.)</label><input name="file" type="file"><button class="btn primary">Créer et ajouter au CTF</button></form></div>`;document.body.appendChild(d);d.querySelector("#cx").onclick=()=>d.remove();d.querySelector("#ecf").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),lab=f.get("lab");if(lab&&!safeHttpUrl(lab))return toast("❌ URL du laboratoire invalide");let {data:id,error}=await sb.rpc("create_ctf_challenge",{p_event:eventId,p_title:f.get("title"),p_category:f.get("category"),p_difficulty:f.get("difficulty"),p_base_points:Number(f.get("base")),p_min_points:Number(f.get("min")),p_dynamic:f.get("dynamic")==="on",p_description:f.get("description"),p_flag:f.get("flag"),p_hint:f.get("hint"),p_lab_url:lab});if(error)return toast("❌ "+errFr(error));let file=f.get("file");if(file?.size){if(file.size>50*1024*1024)toast("⚠ Défi créé, mais fichier supérieur à 50 Mo non envoyé");else{let path=`${id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`,up=await sb.storage.from("challenge-files").upload(path,file,{upsert:false});if(up.error)toast("⚠ Défi créé, fichier non envoyé : "+errFr(up.error));else{let r=await sb.rpc("attach_ctf_challenge_file",{p_challenge:id,p_original_name:file.name.slice(0,255),p_storage_path:path});if(r.error)toast("⚠ Fichier envoyé mais métadonnées non enregistrées : "+errFr(r.error))}}}toast("✅ Défi créé et ajouté au CTF");d.remove();manageModal.remove();organizer(parent)};
}
async function admin(c){
  let [{data:d,error},{data:u},{data:invites,error:inviteError}]=await Promise.all([
    sb.rpc("get_admin_dashboard"),
    sb.from("profiles").select("*").order("created_at",{ascending:false}),
    sb.rpc("admin_get_invitations")
  ]);
  if(error)throw error;if(inviteError)throw inviteError;
  invites=invites||[];
  let max=Math.max(1,...(d.categories||[]).map(x=>Number(x.solves))),st=d.settings||{};
  let inviteRows=invites.map(x=>`<tr><td><code>${esc(x.code||"")}</code></td><td>${esc(fmt(x.created_at))}</td><td><span class="badge ${inviteBadgeClass(x.status)}">${esc(inviteStatusLabel(x.status))}</span></td><td>${esc(fmt(x.expires_at))}</td><td>${x.used_at?esc(fmt(x.used_at)):"—"}</td><td><div class="actions">${x.status==="AVAILABLE"?`<button class="btn ghost" data-inv-qr="${x.id}">QR</button><button class="btn ghost" data-inv-link="${x.id}">Lien</button><button class="btn danger" data-inv-revoke="${x.id}">Révoquer</button>`:`<button class="btn ghost" data-inv-details="${x.id}">Détails</button>`}</div></td></tr>`).join("");

  c.innerHTML=`<section class="hero"><h1>⚙ Administration</h1><p>Gère les membres, les invitations individuelles et l’identité du club.</p></section><div class="grid cols4">${stat("👥","Utilisateurs",d.counts.users)}${stat("✅","Actifs",d.counts.active)}${stat("🚩","Résolutions",d.counts.solves)}${stat("🎯","Tentatives",d.counts.attempts)}</div>
  <div class="grid cols2 mt"><div class="card"><h2>Catégories</h2>${(d.categories||[]).map(x=>`<div class="bar-row"><span>${esc(categoryLabel(x.category))}</span><div class="bar"><span style="width:${Math.max(0,Math.min(100,Number(x.solves)*100/max))}%"></span></div><strong>${x.solves}</strong></div>`).join("")}</div>
  <form id="accessf" class="card form"><h2>🔐 Accès à la plateforme</h2><p class="muted">Les inscriptions utilisent désormais uniquement des invitations individuelles à usage unique.</p><label><input class="inlinecheck" name="reg" type="checkbox" ${st.registrations_open?"checked":""}> Autoriser les nouvelles inscriptions</label><label><input class="inlinecheck" name="maintenance" type="checkbox" ${st.maintenance?"checked":""}> Mode maintenance</label><button class="btn secondary">Enregistrer les paramètres d'accès</button><div class="actions"><button type="button" class="btn ghost" id="expU">Exporter les membres (CSV)</button><button type="button" class="btn ghost" id="backup">Sauvegarde JSON</button></div></form></div>
  <div class="card mt"><div class="between"><div><h2>▦ Invitations à usage unique</h2><p class="muted">Chaque invitation possède un code court de 5 caractères. Le QR ouvre directement le lien d’inscription et devient inutilisable après la première création de compte.</p></div><span class="badge green">${invites.filter(x=>x.status==="AVAILABLE").length} disponible(s)</span></div><form id="invf" class="form mt"><div class="grid cols2"><div><label>Validité du QR</label><select name="valid_days"><option value="1">1 jour</option><option value="3">3 jours</option><option value="7" selected>7 jours</option><option value="14">14 jours</option><option value="30">30 jours</option></select></div><div class="notice"><strong>🔐 Usage unique</strong><p>Donne le QR à un seul futur membre. La première création de compte consomme définitivement l’invitation.</p></div></div><button class="btn primary">Créer un QR d’invitation</button></form><div class="tablewrap mt"><table><thead><tr><th>Code</th><th>Créée le</th><th>Statut</th><th>Expiration</th><th>Utilisée le</th><th>Actions</th></tr></thead><tbody>${inviteRows||`<tr><td colspan="6">Aucune invitation créée.</td></tr>`}</tbody></table></div></div>
  <form id="brandf" class="card form mt"><h2>🎨 Identité et réglages du club</h2><input name="club_name" maxlength="80" value="${esc(st.club_name||appState.club_name||"")}" placeholder="Nom du club" required><input name="tagline" maxlength="120" value="${esc(st.club_tagline||appState.club_tagline||"")}" placeholder="Sous-titre"><textarea name="description" maxlength="300" placeholder="Phrase d'accueil">${esc(st.club_description||appState.club_description||"")}</textarea><label>URL publique utilisée par les QR d'invitation</label><input name="invitation_base_url" type="url" maxlength="300" value="${esc(st.invitation_base_url||appState.invitation_base_url||"https://julioraz0666.github.io/cybsec/")}" placeholder="https://julioraz0666.github.io/cybsec/" required><small class="muted">En production, garde l'URL GitHub Pages. Pour tester avec un téléphone sur le même Wi-Fi, tu peux temporairement mettre l'adresse LAN du PC, par exemple http://192.168.1.10:8080/.</small><label>Format des drapeaux</label><input name="flag_format" maxlength="64" value="${esc(st.flag_format||appState.flag_format||"CYBERCLUB{...}")}" placeholder="CYBERCLUB{...}" required><small class="muted">Utilise exactement un « ... » pour représenter le contenu variable. Exemples : CYBERCLUB{...}, ENI{...}, ENI[...].</small><label>Logo (JPG/PNG/WEBP, 5 Mo max.)</label><input name="logo" type="file" accept="image/jpeg,image/png,image/webp"><button class="btn primary">Enregistrer les réglages</button></form>
  <form id="aif" class="card form mt"><h2>🤖 Assistant IA</h2><label><input class="inlinecheck" name="enabled" type="checkbox" ${st.ai_enabled?"checked":""}> Activer l’assistant IA</label><label>Comportement pendant un CTF ouvert</label><select name="ctf_mode"><option value="disabled" ${st.ai_ctf_mode==="disabled"?"selected":""}>Désactivé</option><option value="general_only" ${(!st.ai_ctf_mode||st.ai_ctf_mode==="general_only")?"selected":""}>Questions générales uniquement</option><option value="hints" ${st.ai_ctf_mode==="hints"?"selected":""}>Indices pédagogiques autorisés</option></select><small class="muted">La clé API IA reste dans les secrets Supabase et n’est jamais placée dans le navigateur.</small><button class="btn secondary">Enregistrer les réglages IA</button></form>
  <form id="af" class="card form mt"><h2>📢 Annonce</h2><input name="title" maxlength="150" required><textarea name="body" maxlength="5000" required></textarea><label><input class="inlinecheck" name="pinned" type="checkbox"> Épingler</label><button class="btn primary">Publier</button></form>
  <div class="card tablewrap mt"><h2>Membres</h2><table><thead><tr><th>Membre</th><th>Rôle</th><th>Statut</th><th>Action</th></tr></thead><tbody>${(u||[]).map(x=>`<tr><td>${esc(x.name)}<br><small>${esc(x.email)}</small><br><small class="muted">@${esc(x.username)}</small></td><td><select data-role="${x.id}" ${x.id===me.id?"disabled":""}>${Object.keys(roles).map(r=>`<option value="${r}" ${x.role===r?"selected":""}>${roles[r]}</option>`).join("")}</select></td><td>${esc(statusLabel(x.status))}</td><td>${x.id===me.id?"—":`<select data-status="${x.id}"><option value="">Choisir...</option>${["ACTIVE","PENDING","SUSPENDED","REJECTED"].map(z=>`<option value="${z}">${statusLabel(z)}</option>`).join("")}</select>`}</td></tr>`).join("")}</tbody></table></div>${table("Journal d’activité",["Date","Utilisateur","Action","Détail"],(d.audit||[]).map(x=>[fmt(x.created_at),x.name||"Système",x.action,x.details||""]))}`;

  const accessf=document.getElementById("accessf"),invf=document.getElementById("invf"),brandf=document.getElementById("brandf"),aif=document.getElementById("aif"),af=document.getElementById("af"),expU=document.getElementById("expU"),backup=document.getElementById("backup");
  accessf.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),{error}=await sb.rpc("admin_access_settings",{p_maintenance:f.get("maintenance")==="on",p_registrations:f.get("reg")==="on"});toast(error?"❌ "+errFr(error):"✅ Paramètres d'accès enregistrés");if(!error){let st2=await sb.rpc("get_app_state");if(st2.data)appState={...appState,...st2.data}}};
  invf.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),btn=e.submitter||e.target.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent="Création…";try{let {data,error}=await sb.rpc("admin_create_invitation",{p_valid_days:Number(f.get("valid_days"))});if(error)return toast("❌ "+errFr(error));toast("✅ QR d’invitation créé");showInvitationModal(data);setTimeout(()=>admin(c),150)}finally{if(document.body.contains(btn)){btn.disabled=false;btn.textContent="Créer un QR d’invitation"}}};
  c.querySelectorAll("[data-inv-qr],[data-inv-details]").forEach(b=>b.onclick=()=>{let x=invites.find(i=>i.id===(b.dataset.invQr||b.dataset.invDetails));if(x)showInvitationModal(x)});
  c.querySelectorAll("[data-inv-link]").forEach(b=>b.onclick=async()=>{let x=invites.find(i=>i.id===b.dataset.invLink);if(!x)return;await navigator.clipboard.writeText(inviteLink(x.code));toast("✅ Lien individuel copié")});
  c.querySelectorAll("[data-inv-revoke]").forEach(b=>b.onclick=async()=>{if(!confirm("Révoquer définitivement cette invitation ?"))return;let {error}=await sb.rpc("admin_revoke_invitation",{p_id:b.dataset.invRevoke});toast(error?"❌ "+errFr(error):"✅ Invitation révoquée");if(!error)admin(c)});
  brandf.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),file=f.get("logo"),newPath=st.logo_path||null,oldPath=st.logo_path||null;if(file?.size){if(file.size>5*1024*1024)return toast("❌ Logo trop grand (5 Mo max.)");if(!["image/jpeg","image/png","image/webp"].includes(file.type))return toast("❌ Format logo non autorisé");let ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";newPath=`club/logo-${Date.now()}.${ext}`;let up=await sb.storage.from("branding").upload(newPath,file,{upsert:false,contentType:file.type});if(up.error)return toast("❌ "+errFr(up.error))}let {data,error}=await sb.rpc("admin_platform_settings",{p_name:f.get("club_name"),p_tagline:f.get("tagline"),p_description:f.get("description"),p_logo_path:newPath,p_invitation_base_url:f.get("invitation_base_url"),p_flag_format:f.get("flag_format")});if(error){if(newPath&&newPath!==oldPath)await sb.storage.from("branding").remove([newPath]);return toast("❌ "+errFr(error))}if(oldPath&&newPath!==oldPath)await sb.storage.from("branding").remove([oldPath]);appState=data||appState;toast("✅ Réglages du club mis à jour");shell();go("admin")};
  aif.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),{data,error}=await sb.rpc("admin_ai_settings",{p_enabled:f.get("enabled")==="on",p_ctf_mode:f.get("ctf_mode")});if(error)return toast("❌ "+errFr(error));appState={...appState,...(data||{})};toast("✅ Réglages IA enregistrés");shell();go("admin")};
  af.onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),{error}=await sb.rpc("admin_announcement",{p_title:f.get("title"),p_body:f.get("body"),p_pinned:f.get("pinned")==="on"});toast(error?"❌ "+errFr(error):"✅ Annonce publiée")};
  c.querySelectorAll("[data-role]").forEach(x=>x.onchange=async()=>{let {error}=await sb.rpc("admin_set_role",{p_user:x.dataset.role,p_role:x.value});toast(error?"❌ "+errFr(error):"✅ Rôle modifié")});
  c.querySelectorAll("[data-status]").forEach(x=>x.onchange=async()=>{if(!x.value)return;let {error}=await sb.rpc("admin_set_status",{p_user:x.dataset.status,p_status:x.value});toast(error?"❌ "+errFr(error):"✅ Statut modifié");if(!error)admin(c)});
  expU.onclick=()=>csvTable("membres.csv",["name","username","email","role","status","xp","level"],u||[]);
  backup.onclick=async()=>{let names=["profiles","courses","lessons","lesson_progress","quiz_results","challenges","challenge_files","writeups","seasons","ctf_events","ctf_event_challenges","ctf_registrations","solves","teams","team_members","announcements"],o={exported_at:new Date().toISOString(),app_settings:st,invitations:invites};for(let n of names)o[n]=(await sb.from(n).select("*")).data||[];dl("cyberclub-backup.json",JSON.stringify(o,null,2),"application/json")};
}
function csvTable(name,h,r){dl(name,[h.map(csvSafe).join(","),...r.map(x=>h.map(k=>csvSafe(x[k])).join(","))].join("\n"),"text/csv")}
function dl(name,text,type){let b=new Blob([text],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}


function ensureV26Styles(){
  if(document.getElementById("v26styles"))return;
  let st=document.createElement("style");st.id="v26styles";st.textContent=`
  .team-code-box{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 16px;border:1px solid var(--line,#2b3653);border-radius:14px;background:rgba(255,255,255,.025)}
  .team-code-box code{display:block;margin-top:5px;font-size:1.2rem;letter-spacing:.08em;word-break:break-all}
  .ai-modal{max-width:820px}
  .ai-chat{min-height:320px;max-height:55vh;overflow:auto;padding:14px;border:1px solid var(--line,#2b3653);border-radius:14px;background:rgba(0,0,0,.12)}
  .ai-msg{max-width:86%;margin:9px 0;padding:11px 13px;border-radius:14px;line-height:1.5}
  .ai-msg.user{margin-left:auto;background:rgba(141,66,255,.22);border:1px solid rgba(141,66,255,.35)}
  .ai-msg.model{margin-right:auto;background:rgba(35,196,255,.10);border:1px solid rgba(35,196,255,.22)}
  .ai-msg.error{margin-right:auto;background:rgba(255,75,95,.10);border:1px solid rgba(255,75,95,.25)}
  .countdown-card{border-color:rgba(35,196,255,.28);background:linear-gradient(135deg,rgba(35,196,255,.07),rgba(141,66,255,.06))}
  .countdown-big{font-size:clamp(1.15rem,2.2vw,1.7rem);font-weight:800;letter-spacing:.02em;margin-top:10px}
  .countdown-inline{font-weight:700;margin-top:8px;color:var(--cyan,#54d7ff)}
  .calendar-list{display:flex;flex-direction:column;gap:10px}
  .calendar-item{display:grid;grid-template-columns:86px 1fr auto;gap:14px;align-items:center;padding:14px;border:1px solid var(--line,#2b3653);border-radius:14px;background:rgba(255,255,255,.02)}
  .calendar-date{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;border-radius:12px;background:rgba(255,255,255,.035);text-transform:capitalize}
  .calendar-date strong{font-size:1.05rem}.calendar-date small{color:var(--muted,#8d96ad)}
  .calendar-body h3{margin:.35rem 0}.calendar-body p{margin:.25rem 0 .45rem}.calendar-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
  @media(max-width:700px){.team-code-box{align-items:stretch;flex-direction:column}.ai-msg{max-width:96%}.calendar-item{grid-template-columns:72px 1fr}.calendar-actions{grid-column:1/-1;justify-content:flex-start}.countdown-card .between{align-items:flex-start;flex-direction:column}}
  `;document.head.appendChild(st);
}
async function init(){
  ensureV26Styles();
  if(!configured())return setup();
  sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  let st=await sb.rpc("get_app_state");if(st.data)appState={...appState,...st.data};document.title=appState.club_name||"Cyber Club";
  let {data}=await sb.auth.getSession();sess=data.session;
  sb.auth.onAuthStateChange((event,s)=>{sess=s;if(event==="PASSWORD_RECOVERY")return setTimeout(recoveryScreen,0);if(event==="SIGNED_OUT")return setTimeout(()=>{me=null;landing()},0)});
  if(sess)boot();else if(inviteFromUrl())auth("register");else landing();
}
init();
})();
