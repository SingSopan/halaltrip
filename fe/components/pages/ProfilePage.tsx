"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays, Check, ChevronDown, ChevronRight, CircleCheck, Compass, Heart,
  Landmark, LogOut, Luggage, MountainSnow, Pencil, ShoppingBag, Soup, Trees,
  UsersRound, VenetianMask,
} from "lucide-react";
import { ProfileAvatar } from "@/components/layout/ProfileAvatar";
import { activityLabels, interestLabels, travelLabels } from "@/src/lib/itinerary-draft";
import { APIError, getMe, getPreferences, savePreferences, updateMe } from "@/src/services";
import { useAuthStore } from "@/src/stores/use-auth-store";
import type { Activity, Interest, Preferences, TravelType, User } from "@/src/types/api";
import { AuthPage } from "./AuthPage";
import styles from "./ProfilePage.module.css";

const interestIcons = {
  culinary: Soup, culture: VenetianMask, nature: Trees,
  shopping: ShoppingBag, adventure: MountainSnow, history: Landmark,
};
const interests = Object.keys(interestIcons) as Interest[];
const defaults: Preferences = { interests: [], activity: "Exploration", travel_type: "Solo" };

function Account({ user, token }: { user: User; token: string }) {
  const setUser = useAuthStore(state => state.setUser);
  const clearSession = useAuthStore(state => state.clearSession);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  function finishEditing() {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus({ preventScroll: true }));
  }
  const update = useMutation({
    mutationFn: (values: Pick<User, "name" | "email">) => updateMe(token, values),
    onSuccess: saved => {
      queryClient.setQueryData(["me", saved.id], saved);
      setUser(saved);
      finishEditing();
    },
  });
  const joined = new Date(user.created_at);

  return <aside className={styles.account} aria-label="Informasi akun">
    <div className={styles.cover}>
      <Image src="/travel/bali-bedugul.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 360px" />
    </div>
    <ProfileAvatar name={user.name} large />
    {editing ? (
      <form className={styles.edit} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        update.mutate({ name: String(data.get("name")).trim(), email: String(data.get("email")).trim() });
      }}>
        <h2>Edit profil</h2>
        <label>Nama lengkap
          <input name="name" defaultValue={user.name} autoComplete="name" maxLength={100} required
            pattern=".*\S.*" title="Masukkan nama Anda" autoFocus disabled={update.isPending} />
        </label>
        <label>Email
          <input name="email" defaultValue={user.email} autoComplete="email" type="email"
            maxLength={254} required disabled={update.isPending} />
        </label>
        {update.isError && <p className={styles.error} role="alert">{update.error.message}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={finishEditing} disabled={update.isPending}>Batal</button>
          <button className={styles.primary} disabled={update.isPending}>{update.isPending ? "Menyimpan…" : "Simpan profil"}</button>
        </div>
      </form>
    ) : (
      <div className={styles.identity}>
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        {!Number.isNaN(joined.getTime()) && <p className={styles.joined}>
          <CalendarDays size={16} aria-hidden="true" />
          Bergabung sejak {joined.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
        </p>}
        <button ref={editButton} className={styles.secondary} onClick={() => { update.reset(); setEditing(true); }}>
          <Pencil size={16} aria-hidden="true" /> Edit profil
        </button>
        {update.isSuccess && <p role="status" className={styles.success}>Profil berhasil diperbarui.</p>}
      </div>
    )}
    <nav className={styles.links} aria-label="Menu profil">
      <Link href="/trips"><Luggage aria-hidden="true" /> Perjalanan saya <ChevronRight aria-hidden="true" /></Link>
      <Link href="/saved"><Heart aria-hidden="true" /> Tempat tersimpan <ChevronRight aria-hidden="true" /></Link>
      <button onClick={() => { clearSession(); queryClient.clear(); }}><LogOut aria-hidden="true" /> Keluar</button>
    </nav>
  </aside>;
}

function PreferenceForm({ token, userId, saved }: { token: string; userId: string; saved?: Preferences }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Preferences>();
  const preferences = draft ?? saved ?? defaults;
  const save = useMutation({
    mutationFn: () => savePreferences(token, preferences),
    onSuccess: result => {
      queryClient.setQueryData(["preferences", userId], result);
      setDraft(undefined);
    },
  });
  function change(values: Partial<Preferences>) {
    save.reset();
    setDraft({ ...preferences, ...values });
  }

  return <form onSubmit={event => { event.preventDefault(); save.mutate(); }}>
    <fieldset className={styles.options} disabled={save.isPending} aria-describedby="interest-hint">
      <legend>Minat perjalanan</legend>
      <p id="interest-hint">{saved ? "Pilih satu atau beberapa minat." : "Pilih setidaknya satu minat untuk menyimpan preferensi pertama Anda."}</p>
      <div className={styles.grid}>
        {interests.map(id => {
          const Icon = interestIcons[id];
          const selected = preferences.interests.includes(id);
          return <label key={id} className={styles.choice}>
            <input type="checkbox" name="interests" value={id} checked={selected}
              onChange={() => change({ interests: selected
                ? preferences.interests.filter(item => item !== id)
                : [...preferences.interests, id] })} />
            <span className={styles.mark} aria-hidden="true">{selected && <Check size={13} strokeWidth={3} />}</span>
            <Icon className={styles[id]} size={32} strokeWidth={1.65} aria-hidden="true" />
            {interestLabels[id]}
          </label>;
        })}
      </div>
    </fieldset>
    <div className={styles.pair}>
      <label>Ritme aktivitas
        <span className={styles.select}>
          <Compass size={19} aria-hidden="true" />
          <select value={preferences.activity} disabled={save.isPending}
            onChange={event => change({ activity: event.target.value as Activity })}>
            {Object.entries(activityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </span>
      </label>
      <label>Teman perjalanan
        <span className={styles.select}>
          <UsersRound size={19} aria-hidden="true" />
          <select value={preferences.travel_type} disabled={save.isPending}
            onChange={event => change({ travel_type: event.target.value as TravelType })}>
            {Object.entries(travelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </span>
      </label>
    </div>
    <div className={styles.save}>
      {save.isError && <p className={styles.error} role="alert">{save.error.message}</p>}
      {save.isSuccess && <p className={styles.success} role="status"><CircleCheck size={18} aria-hidden="true" /> Preferensi tersimpan.</p>}
      <button className={styles.primary} disabled={save.isPending || !preferences.interests.length}>
        {save.isPending ? "Menyimpan…" : "Simpan preferensi"}
      </button>
    </div>
  </form>;
}

export function Profile() {
  const token = useAuthStore(state => state.token);
  const userId = useAuthStore(state => state.user?.id);
  const profile = useQuery({ queryKey: ["me", userId], queryFn: () => getMe(token!), enabled: Boolean(token) });
  const preferences = useQuery({
    queryKey: ["preferences", userId], queryFn: () => getPreferences(token!), enabled: Boolean(token), retry: false,
  });

  if (!token) return <AuthPage />;
  if (profile.isError) return <div className="empty-state">
    <h1>Profil belum dapat dimuat</h1><p role="alert">{profile.error.message}</p>
    <button className={styles.secondary} onClick={() => void profile.refetch()}>Coba lagi</button>
  </div>;
  if (!profile.data) return <p role="status">Memuat profil…</p>;
  const missing = preferences.error instanceof APIError && preferences.error.status === 404;

  return <div className={styles.profile}>
    <h1 className="sr-only">Profil saya</h1>
    <Account user={profile.data} token={token} />
    <section className={styles.preferences} aria-labelledby="preferences-title">
      <h2 id="preferences-title">Preferensi perjalanan</h2>
      <p>Sesuaikan rekomendasi destinasi dengan minat dan gaya perjalanan Anda.</p>
      {preferences.isPending ? <p role="status">Memuat preferensi…</p>
        : preferences.isError && !missing ? <div className={styles.actions}>
          <p className={styles.error} role="alert">{preferences.error.message}</p>
          <button className={styles.secondary} onClick={() => void preferences.refetch()}>Coba lagi</button>
        </div>
        : <PreferenceForm token={token} userId={profile.data.id} saved={preferences.data} />}
    </section>
  </div>;
}
