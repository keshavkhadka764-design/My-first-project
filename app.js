(() => {
"use strict";

// Prevent the app from initializing twice if app.js is included more than once.
if (window.__CINEVERSE_APP_INITIALIZED__) {
 console.warn("CineVerse: app.js was loaded more than once; duplicate initialization skipped.");
 return;
}
window.__CINEVERSE_APP_INITIALIZED__ = true;

const STORAGE_KEY = "cineverse_movies_v1";
const VISIT_KEY = "cineverse_visits_v1";
const BUCKET = "movie-videos";

const starterMovies = [
 {id:"m1",title:"Interstellar",year:2014,genre:"Sci-Fi",rating:8.7,views:1240,poster:"",description:"A team of explorers travels beyond this galaxy to discover whether mankind has a future among the stars.",video_url:""},
 {id:"m2",title:"The Grand Budapest Hotel",year:2014,genre:"Comedy",rating:8.1,views:980,poster:"",description:"A legendary concierge and his young protégé become caught up in a colourful adventure.",video_url:""},
 {id:"m3",title:"Inception",year:2010,genre:"Action",rating:8.8,views:875,poster:"",description:"A skilled thief enters the dreams of others in a high-stakes mission.",video_url:""},
 {id:"m4",title:"The Shawshank Redemption",year:1994,genre:"Drama",rating:9.3,views:720,poster:"",description:"A story of friendship and hope that develops over many years.",video_url:""}
];

const $ = id => document.getElementById(id);

const config = window.CINEVERSE_CONFIG || {};
const supabaseUrl = String(config.supabaseUrl || "").trim();
const supabaseAnonKey = String(config.supabaseAnonKey || "").trim();
const configured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes("PASTE_") &&
  !supabaseAnonKey.includes("PASTE_") &&
  typeof window.supabase?.createClient === "function"
);

const supabaseClient = configured ? window.supabase.createClient(
  supabaseUrl,
  supabaseAnonKey
) : null;

let movies = loadLocal(), activeGenre = "All", currentView = "home", adminUser = null;

function loadLocal(){
 try{return JSON.parse(localStorage.getItem(STORAGE_KEY)) || starterMovies.slice()}
 catch{return starterMovies.slice()}
}

function saveLocal(){
 localStorage.setItem(STORAGE_KEY,JSON.stringify(movies))
}

function esc(s){
 return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))
}

function posterMarkup(movie, cls=""){
 return movie.poster
 ? `<img class="${cls}" src="${esc(movie.poster)}" alt="Poster for ${esc(movie.title)}" onerror="this.outerHTML='<div class=\\'poster-placeholder\\'>${esc(movie.title)}</div>'">`
 : `<div class="poster-placeholder">${esc(movie.title)}</div>`
}

function toast(message){
 $("toast").textContent=message;
 $("toast").classList.remove("hidden");
 clearTimeout(toast.timer);
 toast.timer=setTimeout(()=>$("toast").classList.add("hidden"),3000)
}

function showAdminStatus(message){
 $("admin-status").textContent=message
}

async function loadSharedMovies(){
 if(!supabaseClient){
  showAdminStatus("Setup needed: connect Supabase using the instructions in README_SETUP.md. The public site is currently showing local demo movies.");
  return
 }

 const {data,error}=await supabaseClient.from("movies").select("*").order("created_at",{ascending:false});

 if(error){
  showAdminStatus("Could not load the shared library. Check your Supabase setup and database policies.");
  console.error(error);
  return
 }

 movies=(data||[]).map(m=>({
  ...m,
  video_url:m.video_path
   ?supabaseClient.storage.from(BUCKET).getPublicUrl(m.video_path).data.publicUrl
   :""
 }));

 render();
}

function render(){
 const q=$("search-input").value.trim().toLowerCase();

 let list=movies.filter(m=>
  (activeGenre==="All"||m.genre===activeGenre)&&
  (`${m.title} ${m.genre} ${m.year}`.toLowerCase().includes(q))
 );

 if(["trending","most-viewed","home"].includes(currentView))
  list=list.slice().sort((a,b)=>Number(b.views||0)-Number(a.views||0));

 $("movie-grid").innerHTML=list.map(m=>`
  <article class="movie-card" data-id="${esc(m.id)}">
   <div class="poster-wrap">
    ${posterMarkup(m)}
    <span class="rating">★ ${Number(m.rating||0).toFixed(1)}</span>
    ${m.video_url?'<span class="video-badge">▶ WATCH</span>':''}
   </div>
   <div class="movie-info">
    <h3 class="movie-title">${esc(m.title)}</h3>
    <div class="movie-meta">${esc(m.year||"Year unknown")} <span>·</span> ${esc(m.genre)}</div>
    <div class="card-views">◉ ${Number(m.views||0).toLocaleString()} views</div>
   </div>
  </article>
 `).join("");

 $("empty-state").classList.toggle("hidden",list.length!==0);
 $("stat-movies").textContent=movies.length;
 $("stat-views").textContent=movies.reduce((s,m)=>s+Number(m.views||0),0).toLocaleString();
 $("stat-genres").textContent=new Set(movies.map(m=>m.genre)).size;
 $("stat-visits").textContent=localStorage.getItem(VISIT_KEY)||"1";

 $("top-list").innerHTML=movies.slice()
  .sort((a,b)=>Number(b.views||0)-Number(a.views||0))
  .slice(0,4)
  .map((m,i)=>`
   <div class="top-item">
    <span class="top-number">0${i+1}</span>
    <div>
     <strong>${esc(m.title)}</strong>
     <small>${esc(m.genre)} · ${esc(m.year||"")}</small>
    </div>
    <b>${Number(m.views||0).toLocaleString()} views</b>
   </div>
  `).join("")||'<p class="muted">No movies yet.</p>';

 renderAdmin();
}

function showView(view){
 currentView=view;
 activeGenre="All";

 document.querySelectorAll(".nav-link").forEach(b=>
  b.classList.toggle("active",b.dataset.view===view)
 );

 document.querySelectorAll(".chip").forEach(b=>
  b.classList.toggle("selected",b.dataset.genre==="All")
 );

 const titles={
  home:["HANDPICKED FOR MOVIE LOVERS","Explore the collection"],
  trending:["POPULAR RIGHT NOW","Trending movies"],
  "most-viewed":["VIEWER FAVOURITES","Most viewed movies"],
  library:["YOUR PERSONAL LIBRARY","All movies"]
 };

 $("section-kicker").textContent=titles[view][0];
 $("section-title").innerHTML=titles[view][1]+'<span>.</span>';

 $("search-input").value="";
 render();
 $("collection").scrollIntoView({behavior:"smooth"});
}

function renderAdmin(){
 $("admin-count").textContent=`${movies.length} titles`;

 $("admin-list").innerHTML=movies.map(m=>`
  <div class="admin-row">
   ${m.poster
    ?`<img class="admin-thumb" src="${esc(m.poster)}" alt="">`
    :'<div class="admin-thumb"></div>'}
   <div class="admin-row-info">
    <strong>${esc(m.title)}</strong>
    <small>${esc(m.year||"")} · ${esc(m.genre)}</small>
   </div>
   <button class="small-btn" data-edit="${esc(m.id)}">Edit</button>
   <button class="small-btn delete" data-delete="${esc(m.id)}">Delete</button>
  </div>
 `).join("")||'<p class="muted">Your collection is empty.</p>';
}

function resetForm(){
 $("movie-form").reset();
 $("movie-id").value="";
 $("save-movie").textContent="Add movie →";
}

function openAdmin(){
 $("admin-modal").classList.remove("hidden");
 syncAuthUI();
}

function syncAuthUI(){
 $("admin-auth").classList.remove("hidden");
 $("admin-tools").classList.toggle("hidden",!adminUser);
 $("login-form").classList.toggle("hidden",!!adminUser || !supabaseClient);
 $("logout-button").classList.toggle("hidden",!adminUser);

 if(!supabaseClient)
  showAdminStatus("Setup needed: follow README_SETUP.md to connect Supabase. Do not upload videos until setup is complete.");
 else
  showAdminStatus(adminUser
   ?`Signed in as ${adminUser.email}. You can manage the shared movie library.`
   :"Sign in with your administrator account. Public visitors can watch published movies without signing in.");
}

async function refreshAuth(){
 if(!supabaseClient){
  syncAuthUI();
  return
 }

 const {data}=await supabaseClient.auth.getSession();
 adminUser=data.session?.user||null;
 syncAuthUI();
}

async function openDetail(id){
 const m=movies.find(x=>String(x.id)===String(id));
 if(!m)return;

 const player=m.video_url
  ?`<div class="watch-player"><video controls playsinline preload="metadata" src="${esc(m.video_url)}">Your browser does not support video playback.</video></div>`
  :'<p class="notice">A watchable video has not been added to this title yet.</p>';

 $("detail-content").innerHTML=`
  <div class="detail-layout">
   ${posterMarkup(m,"detail-poster")}
   <div>
    <p class="eyebrow">MOVIE DETAILS</p>
    <h2 id="detail-title">${esc(m.title)}</h2>
    <div class="movie-meta">${esc(m.year||"Year unknown")} · ${esc(m.genre)}</div>
    <p class="detail-rating">★ ${Number(m.rating||0).toFixed(1)} / 10</p>
    <p>${esc(m.description||"No description has been added yet.")}</p>
    ${player}
   </div>
  </div>
 `;

 $("movie-modal").classList.remove("hidden");
}

async function uploadVideo(file){
 if(!file)return "";

 if(!["video/mp4","video/webm","video/ogg"].includes(file.type))
  throw new Error("Choose an MP4, WebM or OGG video file.");

 const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
 const path=`${crypto.randomUUID()}-${safeName}`;

 const {error}=await supabaseClient.storage.from(BUCKET).upload(
  path,file,{upsert:false,contentType:file.type}
 );

 if(error)throw error;

 return path;
}

document.querySelectorAll(".nav-link").forEach(b=>
 b.addEventListener("click",()=>showView(b.dataset.view))
);

$("filter-row").addEventListener("click",e=>{
 const b=e.target.closest("[data-genre]");
 if(!b)return;

 activeGenre=b.dataset.genre;
 document.querySelectorAll(".chip").forEach(x=>
  x.classList.toggle("selected",x===b)
 );
 render();
});

$("search-input").addEventListener("input",render);

$("movie-grid").addEventListener("click",e=>{
 const card=e.target.closest("[data-id]");
 if(card)openDetail(card.dataset.id);
});

$("admin-open").addEventListener("click",openAdmin);

$("search-focus").addEventListener("click",()=>{
 $("search-input").focus();
 $("collection").scrollIntoView({behavior:"smooth"});
});

$("explore-btn").addEventListener("click",()=>
 $("collection").scrollIntoView({behavior:"smooth"})
);

$("featured-details").addEventListener("click",()=>{
 if(movies[0])openDetail(movies[0].id);
});

$("reset-form").addEventListener("click",resetForm);

$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();
 if(!supabaseClient)return;

 $("login-button").disabled=true;
 $("login-button").textContent="Signing in…";

 const {data,error}=await supabaseClient.auth.signInWithPassword({
  email:$("admin-email").value.trim(),
  password:$("admin-password").value
 });

 $("login-button").disabled=false;
 $("login-button").textContent="Sign in →";

 if(error){
  toast("Sign-in failed. Check your email and password.");
  return
 }

 adminUser=data.user;
 syncAuthUI();
 toast("Signed in successfully.");
});

$("logout-button").addEventListener("click",async()=>{
 await supabaseClient.auth.signOut();
 adminUser=null;
 syncAuthUI();
 toast("Signed out.");
});

$("movie-form").addEventListener("submit",async e=>{
 e.preventDefault();

 if(!supabaseClient||!adminUser){
  toast("Sign in after completing Supabase setup.");
  return
 }

 const id=$("movie-id").value;
 const file=$("movie-video").files[0];
 const old=movies.find(m=>String(m.id)===String(id));

 const saveButton=$("save-movie");
 saveButton.disabled=true;
 saveButton.textContent="Saving…";

 try{
  let video_path=old?.video_path||null;

  if(file)video_path=await uploadVideo(file);

  const item={
   title:$("movie-title").value.trim(),
   year:Number($("movie-year").value)||null,
   genre:$("movie-genre").value,
   rating:Number($("movie-rating").value)||0,
   poster:$("movie-poster").value.trim(),
   description:$("movie-description").value.trim(),
   video_path
  };

  let result;

  if(id)
   result=await supabaseClient.from("movies").update(item).eq("id",id).select().single();
  else
   result=await supabaseClient.from("movies").insert(item).select().single();

  if(result.error)throw result.error;

  resetForm();
  await loadSharedMovies();
  toast(id?"Movie updated for everyone.":"Movie added for everyone.");

 }catch(err){
  console.error(err);
  toast(`Save failed: ${err.message||"Check storage and database settings."}`);
 }finally{
  saveButton.disabled=false;
  saveButton.textContent="Add movie →";
 }
});

$("admin-list").addEventListener("click",async e=>{
 const edit=e.target.dataset.edit;
 const del=e.target.dataset.delete;

 if(edit){
  const m=movies.find(x=>String(x.id)===String(edit));
  if(!m)return;

  $("movie-id").value=m.id;
  $("movie-title").value=m.title;
  $("movie-year").value=m.year||"";
  $("movie-genre").value=m.genre;
  $("movie-rating").value=m.rating||"";
  $("movie-poster").value=m.poster||"";
  $("movie-description").value=m.description||"";
  $("save-movie").textContent="Save changes →";
  return
 }

 if(del&&confirm("Delete this movie and its uploaded video?")){
  const m=movies.find(x=>String(x.id)===String(del));

  const {error}=await supabaseClient.from("movies").delete().eq("id",del);

  if(error){
   toast("Delete failed. Check admin permissions.");
   return
  }

  if(m?.video_path)
   await supabaseClient.storage.from(BUCKET).remove([m.video_path]);

  await loadSharedMovies();
  toast("Movie deleted.");
 }
});

document.querySelectorAll("[data-close]").forEach(b=>
 b.addEventListener("click",()=>$(b.dataset.close).classList.add("hidden"))
);

document.querySelectorAll(".modal-backdrop").forEach(m=>
 m.addEventListener("click",e=>{
  if(e.target===m)m.classList.add("hidden");
 })
);

document.addEventListener("keydown",e=>{
 if(e.key==="Escape")
  document.querySelectorAll(".modal-backdrop").forEach(m=>m.classList.add("hidden"));
});

window.addEventListener("scroll",()=>
 $("back-top").classList.toggle("show",window.scrollY>400)
);

$("back-top").addEventListener("click",()=>
 window.scrollTo({top:0,behavior:"smooth"})
);

$("year").textContent=new Date().getFullYear();

let visits=Number(localStorage.getItem(VISIT_KEY)||0)+1;
localStorage.setItem(VISIT_KEY,String(visits));

if("serviceWorker"in navigator&&location.protocol!=="file:")
 window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

if(supabaseClient){
 supabaseClient.auth.onAuthStateChange((_event,session)=>{
  adminUser=session?.user||null;
  syncAuthUI();
 });
}

refreshAuth()
 .then(loadSharedMovies)
 .catch(error => {
  console.error("CineVerse initialization error:", error);
  if ($("admin-status")) showAdminStatus("CineVerse could not finish loading. Check the browser console for details.");
 });
render();
})();
