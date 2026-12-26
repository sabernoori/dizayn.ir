import React,{useState,useEffect} from "react";
import {api} from "./api";
import logo from "../assets/svg/dizayn-logo.svg";
export default function Session({children}){
  const [session,set]=useState(null);
  const [error,fail]=useState("");
  useEffect(()=>{api("session").then(set).catch(()=>fail("اتصال به سرور برقرار نشد."))},[]);
  async function login(e){
    e.preventDefault();
    try { set(await api("login",Object.fromEntries(new FormData(e.target))));fail(""); }
    catch(err){fail(err.message)}
  }
  if(!session&&!error) return <div role="status" style={{minHeight:"100vh",background:localStorage.getItem("studio-theme")==="dark"?"#191819":"white"}} aria-label="بررسی ورود"/>;
  if(session?.user) return children;
  return <main className={'login '+(localStorage.getItem('studio-theme')==='dark'?'dark':'')}>
    <form onSubmit={login}>
      <img width="80" src={logo} alt="دیزاین"/>
      <h1>ورود به استودیو</h1>
      <label>ایمیل<input type="email" autoComplete="username" name="email" dir="ltr" required/></label>
      <label>رمز عبور<input type="password" autoComplete="current-password" name="password" dir="ltr" required/></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={!session} className="primary">ورود</button>
    </form>
  </main>
}
