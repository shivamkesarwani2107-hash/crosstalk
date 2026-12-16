import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api, API_URL } from "./api";
import "./App.css";

function Avatar({ person, large = false }) {
  const initials = (person?.name || "?").split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  return <div className={large ? "avatar avatar-large" : "avatar"}>{person?.avatar ? <img src={person.avatar} alt="" /> : initials}</div>;
}

function Auth({ onLogin }) {
  const [mode, setMode] = useState("login"), [name, setName] = useState(""), [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const data = await api(mode === "login" ? "/auth/login" : "/auth/signup", { method: "POST", body: JSON.stringify({ name, email, password }) });
      onLogin(data.user);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <main className="auth-page">
    <section className="auth-visual"><div className="brand brand-white"><span className="brand-mark">c</span> crosstalk</div><div className="visual-copy"><small>YOUR PEOPLE. YOUR SPACE.</small><h1>Good conversations<br />start here.</h1><p>A calmer place to catch up, share ideas and stay close to the people who matter.</p></div><div className="visual-footer">PRIVATE BY DESIGN · BUILT FOR REAL CONNECTIONS</div><i className="visual-ring ring-a"/><i className="visual-ring ring-b"/></section>
    <section className="auth-side"><div className="auth-mobile brand"><span className="brand-mark">c</span> crosstalk</div><div className="auth-box"><small className="eyebrow">{mode === "login" ? "WELCOME BACK" : "JOIN THE CONVERSATION"}</small><h2>{mode === "login" ? "Sign in to CrossTalk" : "Create your account"}</h2><p className="muted">{mode === "login" ? "Your conversations are waiting for you." : "It only takes a moment to get started."}</p>
      <form onSubmit={submit} className="auth-form">{mode === "signup" && <label>Your name<input required minLength="2" maxLength="40" value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name"/></label>}<label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input required minLength="8" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>{error && <p className="error-box">{error}</p>}<button className="primary-btn" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in →" : "Create account →"}</button></form>
      <p className="auth-toggle">{mode === "login" ? "New to CrossTalk?" : "Already have an account?"} <button onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");}}>{mode==="login"?"Create an account":"Sign in"}</button></p></div><p className="legal">Be kind. Good conversations are built together.</p></section>
  </main>;
}

function Workspace({ user, onLogout }) {
  const [conversations,setConversations]=useState([]),[active,setActive]=useState(null),[messages,setMessages]=useState([]),[search,setSearch]=useState(""),[results,setResults]=useState([]),[draft,setDraft]=useState(""),[typing,setTyping]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[mobile,setMobile]=useState(false);
  const socketRef=useRef(null), bottomRef=useRef(null), typingTimer=useRef(null), activeIdRef=useRef(null);
  activeIdRef.current=active?._id;
  const myId=String(user.id||user._id), other=useMemo(()=>active?.participants?.find(p=>String(p._id)!==myId),[active,myId]);
  const refresh=useCallback(async()=>{try{const d=await api("/conversations");setConversations(d.conversations||[]);}catch(e){setError(e.message);}},[]);
  useEffect(()=>{refresh();},[refresh]);
  useEffect(()=>{
    const socket=io(API_URL,{withCredentials:true});socketRef.current=socket;
    socket.on("connect",()=>{const conversationId=activeIdRef.current;if(conversationId)socket.emit("conversation:join",{conversationId},()=>{});});
    socket.on("message:new",m=>{
      if(String(m.conversation)===String(activeIdRef.current)){
        setMessages(old=>old.some(x=>x._id===m._id)?old:[...old,m]);
      }
      setConversations(old=>old.map(c=>String(c._id)===String(m.conversation)?{...c,lastMessage:m,lastActivityAt:m.createdAt}:c).sort((a,b)=>new Date(b.lastActivityAt)-new Date(a.lastActivityAt)));
    });
    socket.on("typing:update",e=>{if(String(e.conversationId)===String(activeIdRef.current))setTyping(Boolean(e.isTyping));});
    socket.on("messages:read",e=>{setMessages(old=>old.map(m=>String(m.conversation)===String(e.conversationId)?{...m,readBy:[...new Set([...(m.readBy||[]),e.userId])]}:m));});
    socket.on("presence:update",e=>setConversations(old=>old.map(c=>({...c,participants:c.participants.map(p=>String(p._id)===String(e.userId)?{...p,isOnline:e.isOnline,lastSeen:e.lastSeen}:p)}))));
    socket.on("connect_error",e=>setError(e.message||"Live connection unavailable."));
    return()=>{socket.disconnect();socketRef.current=null;};
  },[]);
  useEffect(()=>{
    if(!active?._id){setMessages([]);return;}
    let cancelled=false;setBusy(true);setError("");
    api(`/conversations/${active._id}/messages?limit=50`).then(d=>{if(!cancelled)setMessages(d.messages||[]);}).catch(e=>{if(!cancelled)setError(e.message);}).finally(()=>{if(!cancelled)setBusy(false);});
    if(socketRef.current?.connected)socketRef.current.emit("conversation:join",{conversationId:active._id},()=>{});
    api(`/conversations/${active._id}/read`,{method:"PATCH"}).catch(()=>{});
    return()=>{cancelled=true;};
  },[active?._id]);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:"smooth"});},[messages,typing]);
  useEffect(()=>{const t=setTimeout(async()=>{if(search.trim().length<2){setResults([]);return;}try{const d=await api(`/users/search?q=${encodeURIComponent(search.trim())}`);setResults(d.users||[]);}catch(e){setError(e.message);}},250);return()=>clearTimeout(t);},[search]);
  async function openPerson(person){try{const d=await api(`/conversations/${person._id}`,{method:"POST"});await refresh();setActive(d.conversation);setSearch("");setResults([]);setMobile(true);}catch(e){setError(e.message);}}
  function send(e){e.preventDefault();const text=draft.trim();if(!text||!active?._id)return;if(!socketRef.current?.connected){setError("Live connection is not ready. Please try again.");return;}setDraft("");socketRef.current.emit("message:send",{conversationId:active._id,text},r=>{if(!r?.success){setDraft(text);setError(r?.message||"Message could not be sent.");}});socketRef.current.emit("typing:stop",{conversationId:active._id});}
  function changeDraft(value){setDraft(value);if(!active?._id)return;socketRef.current?.emit("typing:start",{conversationId:active._id});clearTimeout(typingTimer.current);typingTimer.current=setTimeout(()=>socketRef.current?.emit("typing:stop",{conversationId:active._id}),850);}
  async function logout(){try{await api("/auth/logout",{method:"POST"});}finally{onLogout();}}
  const personFor=c=>c.participants?.find(p=>String(p._id)!==myId);
  return <main className="workspace">
    <aside className={`sidebar ${mobile?"hide-mobile":""}`}>
      <header className="side-head"><div className="brand"><span className="brand-mark">c</span> crosstalk</div><button className="square-btn" title="Search people" onClick={()=>document.getElementById("people-search")?.focus()}>＋</button></header>
      <div className="side-intro"><small className="eyebrow">YOUR WORKSPACE</small><h1>Messages<span>.</span></h1><p>Good to see you, {user.name?.split(" ")[0]}.</p></div>
      <div className="search-box"><span>⌕</span><input id="people-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search people by name or email"/>{search&&<button onClick={()=>{setSearch("");setResults([]);}}>×</button>}</div>
      {search.trim().length>=2&&<div className="search-results">{results.length?results.map(p=><button key={p._id} onClick={()=>openPerson(p)}><Avatar person={p}/><span><b>{p.name}</b><small>{p.email}</small></span><i>↗</i></button>):<p>No people found.</p>}</div>}
      <div className="list-label"><span>RECENT CONVERSATIONS</span><span>{String(conversations.length).padStart(2,"0")}</span></div>
      <div className="conversation-list">{conversations.map(c=>{const p=personFor(c);return <button key={c._id} className={active?._id===c._id?"conversation selected":"conversation"} onClick={()=>{setActive(c);setMobile(true);}}><div className="avatar-holder"><Avatar person={p}/><i className={p?.isOnline?"online":"offline"}/></div><span className="conv-copy"><b>{p?.name||"Conversation"}</b><small>{c.lastMessage?.text||"Start a conversation"}</small></span><time>{c.lastMessage?.createdAt?new Date(c.lastMessage.createdAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):""}</time></button>;})}{!conversations.length&&<div className="empty-list"><b>Your space is quiet.</b><p>Search for someone above to start your first conversation.</p></div>}</div>
      <footer className="profile-bar"><Avatar person={user}/><span><b>{user.name}</b><small>{user.email}</small></span><button className="square-btn" title="Sign out" onClick={logout}>↗</button></footer>
    </aside>
    <section className={`chat-panel ${mobile?"show-mobile":""}`}>
      {active?<><header className="chat-head"><button className="back-btn" onClick={()=>setMobile(false)}>←</button><Avatar person={other}/><span className="chat-contact"><b>{other?.name}</b><small>{other?.isOnline?"● Active now":other?.lastSeen?`Last seen ${new Date(other.lastSeen).toLocaleString()}`:"Offline"}</small></span><span className="private-label">✦ &nbsp; PRIVATE CONVERSATION</span></header>
        {error&&<div className="inline-error">{error}<button onClick={()=>setError("")}>×</button></div>}
        <div className="messages"><div className="person-intro"><Avatar person={other} large/><h2>{other?.name}</h2><p>{other?.bio||"This is the beginning of your conversation."}</p><small>✦ &nbsp; You’re connected on CrossTalk</small></div>{busy&&<p className="loading">Loading messages…</p>}{messages.map(m=>{const mine=String(m.sender?._id||m.sender)===myId;return <div key={m._id} className={mine?"message-row mine":"message-row"}><div className="bubble">{m.text}<time>{new Date(m.createdAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}{mine?(m.readBy?.some(id=>String(id)!==myId)?"  ✓✓":"  ✓"):""}</time></div></div>;})}{typing&&<p className="typing-note">{other?.name?.split(" ")[0]||"Someone"} is typing…</p>}<div ref={bottomRef}/></div>
        <form className="composer" onSubmit={send}><div><input value={draft} onChange={e=>changeDraft(e.target.value)} maxLength="5000" placeholder="Write a message…"/><small>{draft.length?draft.length+"/5000":"↵ to send"}</small><button disabled={!draft.trim()} aria-label="Send message">↑</button></div><p>Be kind. Good conversations are built together.</p></form>
      </>:<div className="welcome-chat"><div>✳</div><small className="eyebrow">A LITTLE SPACE TO CONNECT</small><h2>Every great conversation<br/>starts with a hello.</h2><p>Choose someone from your conversations or search for a person to begin.</p></div>}
    </section>
  </main>;
}

export default function App(){
  const [user,setUser]=useState(null),[checking,setChecking]=useState(true);
  useEffect(()=>{api("/auth/me").then(d=>setUser(d.user)).catch(()=>setUser(null)).finally(()=>setChecking(false));},[]);
  if(checking)return <div className="loading-screen"><span className="brand-mark">c</span><p>Getting your space ready…</p></div>;
  return user?<Workspace user={user} onLogout={()=>setUser(null)}/>:<Auth onLogin={setUser}/>;
}
