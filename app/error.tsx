"use client";
import { useEffect, useState } from "react";
import fi from "@/frontend/locales/fi.json";
import en from "@/frontend/locales/en.json";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const [messages, setMessages] = useState(fi);
  useEffect(() => { try { if (localStorage.getItem("sugartracker.language") === "en") setMessages(en); } catch {} }, []);
  return <main><h1>{messages.errors.INTERNAL_ERROR}</h1><button onClick={reset}>{messages.common.retry}</button></main>;
}
