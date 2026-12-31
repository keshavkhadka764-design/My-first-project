const STORAGE_KEY = "cineverse_movies_v1";
const VISIT_KEY = "cineverse_visits_v1";
const starterMovies = [
 {id:"m1",title:"Interstellar",year:2014,genre:"Sci-Fi",rating:8.7,views:1240,poster:"",description:"A team of explorers travels beyond this galaxy to discover whether mankind has a future among the stars."},
 {id:"m2",title:"The Grand Budapest Hotel",year:2014,genre:"Comedy",rating:8.1,views:980,poster:"",description:"A legendary concierge and his young protégé become caught up in a colourful adventure."},
 {id:"m3",title:"Inception",year:2010,genre:"Action",rating:8.8,views:875,poster:"",description:"A skilled thief enters the dreams of others in a high-stakes mission."},
 {id:"m4",title:"The Shawshank Redemption",year:1994,genre:"Drama",rating:9.3,views:720,poster:"",description:"A story of friendship and hope that develops over many years."},
 {id:"m5",title:"Arrival",year:2016,genre:"Sci-Fi",rating:7.9,views:615,poster:"",description:"A linguist is asked to help communicate with visitors from another world."},
 {id:"m6",title:"Knives Out",year:2019,genre:"Thriller",rating:7.9,views:540,poster:"",description:"A detective investigates a mysterious death at an eccentric family gathering."},
 {id:"m7",title:"Spider-Man: Into the Spider-Verse",year:2018,genre:"Action",rating:8.4,views:490,poster:"",description:"A teenager discovers that more than one person can wear the mask."},
 {id:"m8",title:"Little Women",year:2019,genre:"Drama",rating:7.8,views:360,poster:"",description:"Four sisters navigate growing up, ambition, family and change."}
];
let movies = loadMovies(), activeGenre = "All", currentView = "home";
const $ = id => document.getElementById(id);
function loadMovies(){try{const saved=localStorage.getItem(STORAGE_KEY);return saved?JSON.parse(saved):starterMovies.slice()}catch{return starterMovies.slice()}}
function saveMovies(){localStorage.setItem(STORAGE_KEY,JSON.stringify(movies))}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function posterMarkup(movie, cls=""){return movie.poster?`<img class="${cls}" src="${esc(movie.poster)}" alt="Poster for ${esc(movie.title)}" onerror="this.outerHTML='<div class=\\'poster-placeholder\\'>${esc(movie.title)}</div>'">`:`<div class="poster-placeholder">${esc(movie.title)}</div>`}
function render(){
 const q=$("search-input").value.trim().toLowerCase();
 let list=movies.filter(m=>(activeGenre==="All"||m.genre===activeGenre)&&(`${m.title} ${m.genre} ${m.year}`.toLowerCase().includes(q)));
 if(currentView==="trending")list=list.slice().sort((a,b)=>b.views-a.views);
 if(currentView==="most-viewed")list=list.slice().sort((a,b)=>b.views-a.views);
 if(currentView==="home")list=list.slice().sort((a,b)=>b.views-a.views);
 $("movie-grid").innerHTML=list.map(m=>`<article class="movie-card" data-id="${esc(m.id)}"><div class="poster-wrap">${posterMarkup(m)}<span class="rating">★ ${Number(m.rating||0).toFixed(1)}</span></div><div class="movie-info"><h3 class="movie-title">${esc(m.title)}</h3><div class="movie-meta">${esc(m.year||"Year unknown")} <span>·</span> ${esc(m.genre)}</div><div class="card-views">◉ ${Number(m.views||0).toLocaleString()} views</div></div></article>`).join("");
 $("empty-state").classList.toggle("hidden",list.length!==0);
 $("stat-movies").textContent=movies.length;
 $("stat-views").textContent=movies.reduce((s,m)=>s+Number(m.views||0),0).toLocaleString();
 $("stat-genres").textContent=new Set(movies.map(m=>m.genre)).size;
 $("stat-visits").textContent=localStorage.getItem(VISIT_KEY)||"1";
 $("top-list").innerHTML=movies.slice().sort((a,b)=>b.views-a.views).slice(0,4).map((m,i)=>`<div class="top-item"><span class="top-number">0${i+1}</span><div><strong>${esc(m.title)}</strong><small>${esc(m.genre)} · ${esc(m.year||"")}</small></div><b>${Number(m.views||0).toLocaleString()} views</b></div>`).join("")||'<p class="muted">Add a movie to see your ranking.</p>';
 renderAdmin();
}
function showView(view){
 currentView=view;activeGenre="All";
 document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 document.querySelectorAll(".chip").forEach(b=>b.classList.toggle("selected",b.dataset.genre==="All"));
 const titles={home:["HANDPICKED FOR MOVIE LOVERS","Explore the collection"],trending:["POPULAR RIGHT NOW","Trending movies"],"most-viewed":["VIEWER FAVOURITES","Most viewed movies"],library:["YOUR PERSONAL LIBRARY","All movies"]};
 $("section-kicker").textContent=titles[view][0];$("section-title").innerHTML=titles[view][1]+'<span>.</span>';
 $("search-input").value="";render();$("collection").scrollIntoView({behavior:"smooth"});
}
function toast(message){$("toast").textContent=message;$("toast").classList.remove("hidden");clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").classList.add("hidden"),2400)}
function openDetail(id){const m=movies.find(x=>x.id===id);if(!m)return;m.views=Number(m.views||0)+1;saveMovies();render();$("detail-content").innerHTML=`<div class="detail-layout">${posterMarkup(m,"detail-poster")}<div><p class="eyebrow">MOVIE DETAILS</p><h2 id="detail-title">${esc(m.title)}</h2><div class="movie-meta">${esc(m.year||"Year unknown")} · ${esc(m.genre)}</div><p class="detail-rating">★ ${Number(m.rating||0).toFixed(1)} / 10</p><p>${esc(m.description||"No description has been added yet.")}</p><small class="muted">${Number(m.views||0).toLocaleString()} recorded views</small></div></div>`;$("movie-modal").classList.remove("hidden")}
function resetForm(){$("movie-form").reset();$("movie-id").value="";$("save-movie").textContent="Add movie →"}
function renderAdmin(){$("admin-count").textContent=`${movies.length} titles`;$("admin-list").innerHTML=movies.map(m=>`<div class="admin-row">${m.poster?`<img class="admin-thumb" src="${esc(m.poster)}" alt="">`:'<div class="admin-thumb"></div>'}<div class="admin-row-info"><strong>${esc(m.title)}</strong><small>${esc(m.year||"")} · ${esc(m.genre)}</small></div><button class="small-btn" data-edit="${esc(m.id)}">Edit</button><button class="small-btn delete" data-delete="${esc(m.id)}">Delete</button></div>`).join("")||'<p class="muted">Your collection is empty.</p>'}
function openAdmin(){$("admin-modal").classList.remove("hidden");renderAdmin()}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("filter-row").addEventListener("click",e=>{const b=e.target.closest("[data-genre]");if(!b)return;activeGenre=b.dataset.genre;document.querySelectorAll(".chip").forEach(x=>x.classList.toggle("selected",x===b));render()});
$("search-input").addEventListener("input",render);
$("movie-grid").addEventListener("click",e=>{const card=e.target.closest("[data-id]");if(card)openDetail(card.dataset.id)});
$("admin-open").addEventListener("click",openAdmin);
$("search-focus").addEventListener("click",()=>{$("search-input").focus();$("collection").scrollIntoView({behavior:"smooth"})});
$("explore-btn").addEventListener("click",()=>$("collection").scrollIntoView({behavior:"smooth"}));
$("featured-details").addEventListener("click",()=>{if(movies[0])openDetail(movies[0].id)});
$("reset-form").addEventListener("click",resetForm);
$("movie-form").addEventListener("submit",e=>{e.preventDefault();const id=$("movie-id").value;const item={id:id||`m${Date.now()}`,title:$("movie-title").value.trim(),year:Number($("movie-year").value)||"",genre:$("movie-genre").value,rating:Number($("movie-rating").value)||0,poster:$("movie-poster").value.trim(),description:$("movie-description").value.trim(),views:0};if(!item.title)return;if(id){const old=movies.find(m=>m.id===id);item.views=old?.views||0;movies=movies.map(m=>m.id===id?item:m);toast("Movie updated")}else{movies.unshift(item);toast("Movie added to your collection")}saveMovies();resetForm();render()});
$("admin-list").addEventListener("click",e=>{const edit=e.target.dataset.edit,del=e.target.dataset.delete;if(edit){const m=movies.find(x=>x.id===edit);$("movie-id").value=m.id;$("movie-title").value=m.title;$("movie-year").value=m.year;$("movie-genre").value=m.genre;$("movie-rating").value=m.rating;$("movie-poster").value=m.poster;$("movie-description").value=m.description;$("save-movie").textContent="Save changes →";$("admin-title").scrollIntoView({block:"nearest",behavior:"smooth"})}if(del&&confirm("Delete this movie from your collection?")){movies=movies.filter(m=>m.id!==del);saveMovies();render();toast("Movie deleted")}});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).classList.add("hidden")));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.add("hidden")}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal-backdrop").forEach(m=>m.classList.add("hidden"))});
window.addEventListener("scroll",()=>$("back-top").classList.toggle("show",window.scrollY>400));
$("back-top").addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
$("year").textContent=new Date().getFullYear();
let visits=Number(localStorage.getItem(VISIT_KEY)||0)+1;localStorage.setItem(VISIT_KEY,String(visits));
if("serviceWorker"in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
