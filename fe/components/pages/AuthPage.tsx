"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login, register } from "@/src/services";
import { useAuthStore } from "@/src/stores/use-auth-store";
import { APIError } from "@/src/services/client";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Compass } from "lucide-react";

export function AuthPage({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);
  const mutation = useMutation({
    mutationFn: async () => mode === "register" ? register({ name: name.trim(), email: email.trim(), password }) : login({ email: email.trim(), password }),
    onSuccess: (response) => {
      setSession(response.access_token, response.user);
      queryClient.clear();
      const resumePlanner = new URLSearchParams(window.location.search).get("lanjut") === "planner";
      router.push(resumePlanner ? "/planner" : "/trips");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationMessage("");
    if (mode === "register" && !name.trim()) { setValidationMessage("Nama wajib diisi."); return; }
    if (!email.includes("@")) { setValidationMessage("Masukkan email yang valid."); return; }
    const passwordBytes = new TextEncoder().encode(password).length;
    if (passwordBytes < (mode === "register" ? 8 : 1)) {
      setValidationMessage(mode === "register" ? "Password minimal 8 karakter." : "Password wajib diisi.");
      return;
    }
    if (mode === "register" && passwordBytes > 72) {
      setValidationMessage("Password maksimal 72 byte. Gunakan password yang lebih pendek.");
      return;
    }
    mutation.mutate();
  }

  const serverError = mutation.error instanceof APIError
    ? mutation.error.status >= 500
      ? "Layanan akun sedang bermasalah. Silakan coba lagi sebentar."
      : mutation.error.message
    : mutation.error
      ? "Layanan sedang tidak tersedia. Periksa koneksi Anda, lalu coba lagi."
      : "";

  return (
    <section className="auth-landscape" aria-label="Akun HalalTrip">
      <div className="auth-story">
        <Link href="/" className="auth-home"><ArrowLeft size={18} /> Kembali ke beranda</Link>
        <div><Compass size={34} strokeWidth={1.4} aria-hidden="true" /><h2>Perjalanan indah<br />dimulai dari sini.</h2><p>Temukan tempat baru dan susun perjalanan ramah Muslim sesuai keinginan Anda.</p></div>
      </div>
      <div className="auth-panel">
      <h1>{mode === "login" ? "Selamat datang kembali." : "Buat akun Anda."}</h1>
      <p>{mode === "login" ? "Masuk untuk melanjutkan rencana perjalanan Anda." : "Simpan itinerary dan kelola semua perjalanan dalam satu tempat."}</p>
      <form className="auth-form" onSubmit={submit}>
        {mode === "register" && <label className="form-label">Nama<input autoComplete="name" className="form-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required /></label>}
        <label className="form-label">Email<input type="email" autoComplete="email" className="form-input" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required /></label>
        <div className="auth-password-field"><label className="form-label" htmlFor="auth-password">Kata sandi</label><div className="auth-password"><input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} className="form-input" value={password} onChange={(event) => setPassword(event.target.value)} minLength={mode === "register" ? 8 : 1} maxLength={72} aria-describedby={mode === "register" ? "password-hint" : undefined} required /><button type="button" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>{mode === "register" && <p id="password-hint" className="auth-hint">Gunakan minimal 8 karakter.</p>}</div>
        {(validationMessage || mutation.error) && <p className="error-text" role="alert">{validationMessage || serverError}</p>}
        <button className="button primary" type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Mengirim..." : mode === "login" ? "Masuk ke akun" : "Buat akun"}<ArrowRight size={18} /></button>
      </form>
      <p className="auth-switch">{mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"} <button type="button" disabled={mutation.isPending} onClick={() => { setMode(mode === "login" ? "register" : "login"); setShowPassword(false); mutation.reset(); setValidationMessage(""); }}>{mode === "login" ? "Daftar sekarang" : "Masuk"}</button></p>
      </div>
      <a className="auth-photo-source" href="https://www.pexels.com/photo/a-woman-in-brown-hijab-wearing-black-backpack-13535039/" target="_blank" rel="noreferrer">Serambi masjid, Istanbul · Doğukan / Pexels</a>
    </section>
  );
}
