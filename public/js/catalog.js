(function(){
  var API='/animals'; // GET -> getAnimals in animalsController.js
  var SAMPLE=[
    {_id:'1',name:'Misu',species:'Cat',breed_primary:'Domestic Shorthair',age:2,sex:'Female',adoption_status:'available'},
    {_id:'2',name:'Firulais',species:'Dog',breed_primary:'Labrador',age:3,sex:'Male',adoption_status:'available'},
    {_id:'3',name:'Copito',species:'Rabbit',breed_primary:'Holland Lop',age:1,sex:'Male',adoption_status:'in_process'},
    {_id:'4',name:'Luna',species:'Cat',breed_primary:'Siamese Mix',age:4,sex:'Female',adoption_status:'adopted'},
    {_id:'5',name:'Rocky',species:'Dog',breed_primary:'Border Collie',age:5,sex:'Male',adoption_status:'available'},
    {_id:'6',name:'Nube',species:'Cat',breed_primary:'Persian Mix',age:null,sex:'Female',adoption_status:'in_process'}
  ];
  var T={
    en:{nav_home:'Home',nav_catalog:'Catalog',nav_contact:'Contact Us',h1:'Meet our Friends',sub:'Every pet below is waiting for a home. Tap the paw to start an adoption.',search:'Search by name, species or breed',c_name:'Name',c_species:'Species',c_breed:'Breed',c_age:'Age (yrs)',c_sex:'Sex',c_status:'Status',c_adopt:'Adopt',available:'Available',in_process:'In process',adopted:'Adopted',female:'Female',male:'Male',na:'Not available for adoption',adopt_btn:'Adopt',loading:'Loading Friends…',empty:'No Friends found.',count:'{n} Friends',toast:'Adoption request started for {n}',demo:'Showing sample data: /api/animals was not reachable.'},
    es:{nav_home:'Inicio',nav_catalog:'Catálogo',nav_contact:'Contáctanos',h1:'Conoce a nuestros Amigos',sub:'Cada mascota de la lista espera un hogar. Toca la patita para iniciar una adopción.',search:'Buscar por nombre, especie o raza',c_name:'Nombre',c_species:'Especie',c_breed:'Raza',c_age:'Edad (años)',c_sex:'Sexo',c_status:'Estado',c_adopt:'Adoptar',available:'Disponible',in_process:'En proceso',adopted:'Adoptado',female:'Hembra',male:'Macho',na:'No disponible para adopción',adopt_btn:'Adoptar',loading:'Cargando Amigos…',empty:'No se encontraron Amigos.',count:'{n} Amigos',toast:'Solicitud de adopción iniciada para {n}',demo:'Mostrando datos de ejemplo: no se pudo acceder a /api/animals.'}
  };
  var lang='en',data=[],loading=true,query='';
  var $=function(s){return document.querySelector(s)};
  var PAW='<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.5" ry="4.5"/><ellipse cx="5" cy="11" rx="2.2" ry="3"/><ellipse cx="9.5" cy="6.5" rx="2.2" ry="3"/><ellipse cx="14.5" cy="6.5" rx="2.2" ry="3"/><ellipse cx="19" cy="11" rx="2.2" ry="3"/>';
  var LOCK='<circle cx="19" cy="19" r="5" fill="var(--line)" stroke="none"/><rect x="16.6" y="18.6" width="4.8" height="3.6" rx=".8" fill="currentColor" stroke="none"/><path class="lock" d="M17.6 18.6v-1.2a1.4 1.4 0 0 1 2.8 0v1.2"/>';
  function t(k){return T[lang][k]}
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
  function cell(key,content,cls){var td=el('td',cls);td.setAttribute('data-label',t(key));if(content&&content.nodeType)td.appendChild(content);else td.textContent=content;return td}
  function toast(m){var x=$('#toast');x.textContent=m;x.classList.add('show');clearTimeout(toast.id);toast.id=setTimeout(function(){x.classList.remove('show')},2600)}
  // Hook: replace with your real adoption request (e.g. POST /api/adoptions)
  function adopt(a){toast(t('toast').replace('{n}',a.name))}

  function pawCell(a,status){
    var wrap=el('span','wrap'),btn=el('button','paw'),blocked=status!=='available';
    btn.type='button';
    btn.setAttribute('aria-label',blocked?t('na'):t('adopt_btn')+' '+a.name);
    btn.innerHTML=PAW+(blocked?LOCK:'')+'</svg>';
    if(blocked){
      btn.disabled=true;
      wrap.tabIndex=0;
      wrap.appendChild(btn);
      wrap.appendChild(el('span','tip',t('na')));
    }else{
      btn.addEventListener('click',function(){adopt(a)});
      wrap.appendChild(btn);
    }
    return wrap;
  }

  function render(){
    var q=query.trim().toLowerCase(),rows=$('#rows');
    rows.textContent='';
    var list=data.filter(function(a){return !q||[a.name,a.species,a.breed_primary].join(' ').toLowerCase().indexOf(q)>-1});
    list.forEach(function(a){
      var status=a.adoption_status||'available',sex=String(a.sex||'').toLowerCase(),tr=el('tr');
      tr.appendChild(cell('c_name',a.name,'name'));
      tr.appendChild(cell('c_species',a.species));
      tr.appendChild(cell('c_breed',a.breed_primary));
      tr.appendChild(cell('c_age',a.age==null?'—':String(a.age)));
      tr.appendChild(cell('c_sex',t(sex)||a.sex||'—'));
      tr.appendChild(cell('c_status',el('span','badge '+status,t(status)||status)));
      tr.appendChild(cell('c_adopt',pawCell(a,status),'act'));
      rows.appendChild(tr);
    });
    $('#state').textContent=loading?t('loading'):(list.length?'':t('empty'));
    $('#count').textContent=loading?'':t('count').replace('{n}',list.length);
  }

  function apply(l){
    lang=l;document.documentElement.lang=l;
    document.querySelectorAll('[data-i18n]').forEach(function(e){e.textContent=t(e.getAttribute('data-i18n'))});
    document.querySelectorAll('[data-i18n-ph]').forEach(function(e){e.placeholder=t(e.getAttribute('data-i18n-ph'))});
    document.querySelectorAll('.nav-item').forEach(function(a){a.setAttribute('aria-label',a.querySelector('.tip').textContent)});
    document.querySelectorAll('.lang button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.lang===l))});
    render();
  }

  var saved='en';
  try{saved=localStorage.getItem('lcp-lang')||'en'}catch(e){}
  apply(T[saved]?saved:'en');
  document.querySelectorAll('.lang button').forEach(function(b){
    b.addEventListener('click',function(){apply(b.dataset.lang);try{localStorage.setItem('lcp-lang',b.dataset.lang)}catch(e){}});
  });
  $('#q').addEventListener('input',function(e){query=e.target.value;render()});

  fetch(API,{headers:{Accept:'application/json'}})
    .then(function(r){if(!r.ok)throw 0;return r.json()})
    .then(function(d){if(!Array.isArray(d))throw 0;data=d})
    .catch(function(){data=SAMPLE;$('#demo').hidden=false})
    .then(function(){loading=false;render()});
})();