"use client";
import { useEffect, useRef, useState } from "react";
import type { AppConfig } from "./lib/config";
import fi from "./locales/fi.json";
import en from "./locales/en.json";
export default function VueMount({ config }: { config: AppConfig }) {
  const target = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [messages, setMessages] = useState(fi);
  useEffect(() => {
    let disposed = false; let unmount: (() => void) | undefined;
    try { if (localStorage.getItem("sugartracker.language") === "en") setMessages(en); } catch {}
    // Vue owns this empty container only after React hydration has completed.
    const source = "/client/app.js";
    void import(/* webpackIgnore: true */ source).then(module => {
      if (disposed || !target.current) return;
      unmount = module.mount(target.current, config); setStatus("ready");
    }).catch(() => { if (!disposed) setStatus("error"); });
    return () => { disposed = true; unmount?.(); };
  }, [config]);
  return <><div id="vue-app" ref={target} />{status !== "ready" &&
    <p role={status === "error" ? "alert" : "status"}>{status === "error" ? messages.errors.INTERNAL_ERROR : messages.common.loading}</p>}</>;
}
