import React, {useEffect, useRef, useState} from "react";
import {createRoot} from "react-dom/client";
import {BookOpen, Bookmark, LibraryBig, Plus, Search, X, ChevronDown, ChevronLeft,
  ChevronRight, ArrowUpDown, ArrowLeft, Pencil, Trash2, Check, ExternalLink} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import Cover from "./Cover";

const api = "http://127.0.0.1:8000";
const initial = {q:"",author:"",genre:"",sort:"recent",page:1};
const thisYear = new Date().getFullYear();

async function request(path,method="GET",body) {
  const res = await fetch(api+"/api/"+path, {
    method, headers: body ? {"Content-Type":"application/json"} : {},
    body: body && JSON.stringify(body)
  }).catch(()=>{throw Error("Сервер недоступен. Проверьте подключение и повторите попытку.")});
  if(res.status===204) return;
  const data = await res.json();
  if(!res.ok) throw Error(typeof data.detail==="string"?data.detail:"Проверьте значения полей.");
  return data;
}

function Select({label, value, options, onChange, children}) {
  return <label className="select">{children}
    <select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>
      {options.map(([id,text])=><option key={id} value={id}>{text}</option>)}
    </select><ChevronDown size={16}/>
  </label>;
}

function Form({book,options,save,busy}) {
  const [values,set]=useState(book||{title:"",author:"",genre:"",year:thisYear,description:"",favorite:false});
  const field=name=>({name,value:values[name],onChange:e=>set({...values,[name]:e.target.value})});
  const submit=e=>{
    e.preventDefault();
    const {id,...body}=values;
    save(body,id);
  };
  return <form onSubmit={submit}>
    <h1>{book?"Редактирование книги":"Новая книга"}</h1>
    <label>Название<input autoFocus required pattern=".*\S.*" maxLength="150" placeholder="Например, Метель" {...field("title")}/></label>
    <label>Автор<input required pattern=".*\S.*" list="authors" maxLength="100" placeholder="Имя и фамилия" {...field("author")}/></label>
    <div className="fields">
      <label>Жанр<input list="genres" required pattern=".*\S.*" maxLength="50" placeholder="Выберите или введите" {...field("genre")}/></label>
      <label>Год издания<input required type="number" min="1" max={thisYear} name="year" value={values.year} onChange={e=>set({...values,year:e.target.value===""?"":+e.target.value})}/></label>
    </div>
    {Object.entries(options).map(([k,arr])=><datalist key={k} id={k}>{arr.map(v=><option key={v} value={v}/>)}</datalist>)}
    <label>Описание <small>необязательно</small><textarea maxLength="1500" rows="4" placeholder="О чём эта книга?" {...field("description")}/></label>
    <div className="actions">
      <button className="primary" disabled={busy}><Check/>{book?"Сохранить изменения":"Добавить книгу"}</button>
      <a className="button" href={book?"#/book/"+book.id:"#/"}>Отмена</a>
    </div>
  </form>;
}

function DeleteDialog({book,remove,busy,error}) {
  const dialog=useRef();
  return <>
    <button className="danger" onClick={()=>dialog.current.showModal()}><Trash2/>Удалить</button>
    <dialog ref={dialog} aria-labelledby="question">
      <h2 id="question">Удалить книгу?</h2>
      <p>«{book.title}» исчезнет из каталога. Отменить удаление нельзя.</p>
      {error && <p role="alert">{error}</p>}
      <div className="actions"><button autoFocus onClick={()=>dialog.current.close()}>Отмена</button>
        <button className="red" disabled={busy} onClick={remove}>Удалить книгу</button></div>
    </dialog>
  </>;
}

function App(){
  const [route,navigate]=useState(location.hash||"#/");
  const [,screen,id]=route.split("/");
  const [filters,setFilters]=useState(initial);
  const [options,setOptions]=useState({authors:[],genres:[]});
  const [catalog,setCatalog]=useState({items:[],total:0});
  const [book,setBook]=useState(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [toast,notify]=useState("");
  const [version,refresh]=useState(0);
  const favorites = screen==="favorites";
  const listing = favorites || !screen;
  const lastList = useRef("#/");
  const {q,author,genre,sort,page}=filters;
  const filter=change=>setFilters({...filters,page:1,...change});
  const pages=Math.ceil(catalog.total/8);
  const reset=()=>setFilters(initial);
  useEffect(()=>{
    function change(){navigate(location.hash||"#/"); window.scrollTo(0,0)}
    window.addEventListener("hashchange",change);
    return ()=>window.removeEventListener("hashchange",change);
  },[]);
  useEffect(()=>{
    if(!toast) return;
    const t=setTimeout(()=>notify(""),2700);
    return ()=>clearTimeout(t);
  },[toast]);
  useEffect(()=>{
    let active=true;
    setError("");
    if(listing) lastList.current=route;
    else {setLoading(true); setBook(null)}
    async function load(){
      const params=new URLSearchParams(filters);
      if(favorites) params.set("favorite","true");
      const data=await Promise.all([
        request("authors"), request("genres"),
        listing?request("books?"+params):id?request("books/"+id):null
      ]);
      if(!active)return;
      const [authors,genres,result]=data;
      setOptions({authors,genres});
      if(listing){
        if((author&&!authors.includes(author))||(genre&&!genres.includes(genre))){
          filter({author:authors.includes(author)?author:"",genre:genres.includes(genre)?genre:""});
          return;
        }
        if(page>1&&!result.items.length){filter({page:Math.max(1,Math.ceil(result.total/8))});return}
        setCatalog(result);
      }else setBook(result);
      setLoading(false);
    }
    const timer=setTimeout(()=>load().catch(e=>{if(active){setError(e.message);setLoading(false)}}),listing&&q?180:0);
    return ()=>{active=false;clearTimeout(timer)};
  },[route,filters,version]);

  async function mutate(fn,message){
    setBusy(true);setError("");
    try{await fn();notify(message)}
    catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  function save(body,key){
    mutate(async()=>{
      const saved=await request(key?"books/"+key:"books",key?"PUT":"POST",body);
      if(!key){reset();lastList.current="#/"}
      location.hash="#/book/"+saved.id;
    },key?"Изменения сохранены":"Книга добавлена");
  }
  function remove(){
    mutate(async()=>{await request("books/"+id,"DELETE");location.hash=lastList.current},"Книга удалена");
  }
  function mark(b){
    mutate(async()=>{
      const saved=await request("books/"+b.id+"/favorite?favorite="+!b.favorite,"PUT");
      if(listing)refresh(v=>v+1);else setBook(saved);
    },b.favorite?"Убрано из избранного":"Добавлено в избранное");
  }
  const bookmark=b=><button className={"mark "+(b.favorite?"marked":"")} disabled={busy}
    onClick={()=>mark(b)} title={b.favorite?"Убрать из избранного":"В избранное"}
    aria-label={(b.favorite?"Убрать из избранного · ":"В избранное · ")+b.title}>
    <Bookmark fill={b.favorite?"currentColor":"none"}/></button>;
  const opts=(arr,text)=>[["",text],...arr.map(v=>[v,v])];
  return <>
    <header><div className="wrap">
      <a className="brand" href="#/" onClick={reset}><BookOpen/>Полка</a>
      <nav>
        <a className={listing&&!favorites?"active":""} href="#/" onClick={reset}><LibraryBig/>Каталог</a>
        <a className={favorites?"active":""} href="#/favorites" onClick={reset}><Bookmark/>Избранное</a>
      </nav>
      <a href={api+"/docs"} target="_blank" rel="noreferrer" className="docs">API <ExternalLink size={15}/></a>
      <a className="button primary" href="#/new"><Plus/>Добавить книгу</a>
    </div></header>
    <main className="wrap">
      {!listing&&<a href={screen==="edit"?"#/book/"+id:lastList.current} className="back"><ArrowLeft/>{screen==="edit"?"К книге":"К списку книг"}</a>}
      {error&&<div role="alert">{error} <button onClick={()=>refresh(v=>v+1)}>Повторить</button></div>}
      {listing?<><div className="heading"><h1>{favorites?"Избранное":"Моя библиотека"}</h1><span>{catalog.total}</span></div>
        <div className="filters">
          <label className="search"><Search/><input aria-label="Поиск" placeholder="Найти книгу или автора" maxLength="150" value={q} onChange={e=>filter({q:e.target.value})}/>{q&&<button aria-label="Очистить" onClick={()=>filter({q:""})}><X/></button>}</label>
          <Select label="Автор" value={author} options={opts(options.authors,"Все авторы")} onChange={author=>filter({author})}/>
          <Select label="Жанр" value={genre} options={opts(options.genres,"Все жанры")} onChange={genre=>filter({genre})}/>
          <Select label="Сортировка" value={sort} options={[["recent","Сначала новые"],["title","По названию"],["author","По автору"],["year","По году издания"]]} onChange={sort=>filter({sort})}><ArrowUpDown size={17}/></Select>
        </div>
        {(author||genre||q)&&<button className="reset" onClick={reset}><X size={15}/>Сбросить фильтры</button>}
        {loading?<p>Загрузка…</p>:!error&&!catalog.items.length?<div className="empty"><BookOpen size={44}/><h2>{q||genre||author?"Ничего не найдено":favorites?"В избранном пока нет книг":"Каталог пока пуст"}</h2><p>{q||genre||author?"Измените поисковый запрос или сбросьте фильтры.":favorites?"Нажмите на закладку в каталоге.":"Добавьте первую книгу."}</p></div>:
        <div className="grid">{catalog.items.map(b=>
          <article key={b.id}><a href={"#/book/"+b.id}>
            <Cover book={b}/><h2>{b.title}</h2><p>{b.author}</p>
            <div className="meta"><span>{b.genre}</span>·<span>{b.year}</span></div>
          </a>{bookmark(b)}</article>
        )}</div>}
        {pages>1&&<div className="pagination">
          <button aria-label="Назад" disabled={page===1} onClick={()=>{filter({page:page-1});window.scrollTo(0,0)}}><ChevronLeft/></button>
          {page} из {pages}
          <button aria-label="Вперёд" disabled={page===pages} onClick={()=>{filter({page:page+1});window.scrollTo(0,0)}}><ChevronRight/></button>
        </div>}
      </>:loading?<p>Загрузка…</p>:screen==="new"||screen==="edit"&&book?
        <Form key={route} book={screen==="new"?null:book} options={options} save={save} busy={busy}/>:
        book&&book.id===Number(id)&&<section className="detail">
        <div className="visual"><Cover book={book}/>{bookmark(book)}</div>
        <div className="info"><h1>{book.title}</h1><p className="author">{book.author}</p>
          <dl><dt>Жанр</dt><dd>{book.genre}</dd><dt>Год издания</dt><dd>{book.year}</dd></dl>
          <p className="description">{book.description||"Описание пока не добавлено."}</p>
          <div className="actions"><a href={"#/edit/"+id} className="button primary"><Pencil/>Редактировать</a>
          <DeleteDialog book={book} busy={busy} remove={remove} error={error}/></div>
        </div></section>}
    </main>
    {toast&&<div className="toast" role="status"><Check/>{toast}</div>}
  </>;
}

createRoot(document.getElementById("root")).render(<App/>);

