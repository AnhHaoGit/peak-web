"use client";

import React from "react";
import Link from "next/link";
import PullToRefreshComponent from "@/components/PullToRefreshComponent";
import { Field, inputClass, PrimaryButton, Sheet } from "@/components/Sheet";
import { SymbolView } from "@/components/SymbolView";
import { useAuth } from "@/context/auth";
import { useDisplayProfile, useUpdateProfile, useUserData } from "@/hooks/use-user-data";
import { BASE_URL } from "@/lib/constants";
import { longDate, toDateInput } from "@/lib/dates";
import showToast from "@/lib/toast";

const profileOptions = [
  { symbolName: "medal.fill", title: "Achievements", link: "achievements" },
  { symbolName: "scalemass.fill", title: "Measurements", link: "measurements" },
  { symbolName: "calendar.badge.clock", title: "Edit workout routine", link: "edit-workout-routine" },
];

type SheetName = "name" | "birthday" | "picture" | "delete" | null;

const rowClass =
  "flex w-full flex-row items-center justify-between rounded-full border-2 border-primary bg-background/80 px-4 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]";

const RowContent = ({ symbolName, title, value }: { symbolName: string; title: string; value?: string }) => (
  <>
    <span className="flex min-w-0 flex-row items-center justify-center gap-3">
      <SymbolView name={symbolName} weight="bold" size={18} />
      <span className="font-sans-semibold text-lg text-text-primary">{title}</span>
    </span>
    <span className="flex min-w-0 items-center gap-2">
      {value && <span className="truncate font-sans-medium text-sm text-text-secondary">{value}</span>}
      <SymbolView name="chevron.right" tintColor="#717171" size={15} />
    </span>
  </>
);

function ageFrom(birthday: string) {
  const [y, m, d] = birthday.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const { userData } = useUserData();
  const { name, picture } = useDisplayProfile();
  const [sheet, setSheet] = React.useState<SheetName>(null);
  const close = React.useCallback(() => setSheet(null), []);

  const birthday = userData?.birthday;
  const notificationsOn =
    userData?.notificationSettings &&
    (userData.notificationSettings.workoutReminders || userData.notificationSettings.dailySummary);

  return (
    <PullToRefreshComponent>
      <div className="mt-4 flex w-full flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => setSheet("picture")}
          aria-label="Change profile picture"
          className="relative flex aspect-square h-28 animate-pop items-center justify-center rounded-full border-2 border-primary bg-background/80 transition-transform active:scale-95"
        >
          <div className="flex h-[90%] w-[90%] items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-background">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {picture && <img src={picture} alt="" referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" />}
          </div>
          <span className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border-2 border-black bg-white">
            <SymbolView name="pencil" tintColor="#000" weight="bold" size={13} />
          </span>
        </button>
        <h1 className="animate-fade-up font-sans-bold text-3xl text-text-primary">{name}</h1>
      </div>

      <div className="stagger mt-8 flex w-full animate-fade-up flex-col gap-2" style={{ "--i": 1 } as React.CSSProperties}>
        {profileOptions.map((o) => (
          <Link key={o.link} href={`/profile/${o.link}`} className={rowClass}>
            <RowContent symbolName={o.symbolName} title={o.title} />
          </Link>
        ))}
      </div>

      <div className="stagger mt-8 flex w-full animate-fade-up flex-col gap-2" style={{ "--i": 2 } as React.CSSProperties}>
        <h2 className="mb-2 font-sans-bold text-lg text-text-secondary">Information</h2>
        <button type="button" className={rowClass} onClick={() => setSheet("name")}>
          <RowContent symbolName="textformat" title="Name" value={name} />
        </button>
        <button type="button" className={rowClass} onClick={() => setSheet("birthday")}>
          <RowContent symbolName="birthday.cake.fill" title="Birthday" value={birthday ? `${ageFrom(birthday)} years` : "Add"} />
        </button>
        <Link href="/profile/notifications" className={rowClass}>
          <RowContent symbolName="bell.fill" title="Notifications" value={notificationsOn === false ? "Off" : undefined} />
        </Link>
        <button type="button" className={rowClass} onClick={() => setSheet("picture")}>
          <RowContent symbolName="person.crop.circle" title="Profile picture" />
        </button>
      </div>

      <div className="stagger mt-6 w-full animate-fade-up" style={{ "--i": 3 } as React.CSSProperties}>
        <div className="rounded-3xl border-2 border-primary bg-background/80">
          <button
            type="button"
            onClick={signOut}
            className="flex w-full flex-row items-center justify-between border-b border-primary px-4 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <RowContent symbolName="rectangle.portrait.and.arrow.right" title="Sign out" />
          </button>
          <button
            type="button"
            onClick={() => setSheet("delete")}
            className="flex w-full flex-row items-center justify-between px-4 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <span className="flex flex-row items-center justify-center gap-3">
              <SymbolView name="trash.fill" tintColor="#ff5050" weight="bold" size={18} />
              <span className="font-sans-semibold text-lg text-accent-1">Delete account</span>
            </span>
            <SymbolView name="chevron.right" tintColor="#ff5050" size={15} />
          </button>
        </div>
      </div>

      <NameSheet open={sheet === "name"} onClose={close} current={name} />
      <BirthdaySheet open={sheet === "birthday"} onClose={close} current={birthday} />
      <PictureSheet open={sheet === "picture"} onClose={close} />
      <DeleteSheet open={sheet === "delete"} onClose={close} />
    </PullToRefreshComponent>
  );
}

/** Resets a sheet's form each time it opens. */
function useOnOpen(open: boolean, reset: () => void) {
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) reset();
  }
}

function NameSheet({ open, onClose, current }: { open: boolean; onClose: () => void; current: string }) {
  const update = useUpdateProfile();
  const [value, setValue] = React.useState(current);
  const [saving, setSaving] = React.useState(false);
  useOnOpen(open, () => setValue(current));

  const save = async () => {
    if (!value.trim()) return showToast("infoToast", "Your name can't be empty.");
    setSaving(true);
    try {
      await update({ name: value.trim() });
      showToast("successToast", "Name updated.");
      onClose();
    } catch (e) {
      showToast("errorToast", (e as Error).message || "Cannot update your name.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Name"
      footer={
        <PrimaryButton onClick={save} disabled={saving || value.trim() === current}>
          {saving ? "Saving..." : "Save"}
        </PrimaryButton>
      }
    >
      <Field label="Display name" hint="Shown on your Home screen and profile.">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          maxLength={60}
          autoComplete="name"
          className={inputClass}
        />
      </Field>
    </Sheet>
  );
}

function BirthdaySheet({ open, onClose, current }: { open: boolean; onClose: () => void; current?: string }) {
  const update = useUpdateProfile();
  const [value, setValue] = React.useState(current ?? "");
  const [saving, setSaving] = React.useState(false);
  useOnOpen(open, () => setValue(current ?? ""));

  const save = async (next: string | null) => {
    setSaving(true);
    try {
      await update({ birthday: next });
      showToast("successToast", next ? "Birthday saved." : "Birthday removed.");
      onClose();
    } catch (e) {
      showToast("errorToast", (e as Error).message || "Cannot save your birthday.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Birthday"
      footer={
        <div className="flex flex-col gap-2">
          <PrimaryButton onClick={() => save(value)} disabled={saving || !value || value === current}>
            {saving ? "Saving..." : "Save"}
          </PrimaryButton>
          {current && (
            <button type="button" onClick={() => save(null)} disabled={saving} className="pressable py-2 font-sans-semibold text-sm text-accent-1">
              Remove birthday
            </button>
          )}
        </div>
      }
    >
      <Field label="Date of birth" hint="Used to show your age. Only you can see it.">
        <input type="date" value={value} max={toDateInput()} onChange={(e) => setValue(e.target.value)} className={`${inputClass} [color-scheme:dark]`} />
      </Field>
      {value && (
        <p className="animate-fade-up rounded-2xl bg-primary/50 px-4 py-3 font-sans-medium text-sm text-text-secondary">
          {longDate(`${value}T12:00:00`)} · <span className="text-text-primary">{ageFrom(value)} years old</span>
        </p>
      )}
    </Sheet>
  );
}

/** Resizes and center-crops an image file to a small square JPEG data URL. */
async function toSquareJpeg(file: File, size = 320) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

function PictureSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const { userData } = useUserData();
  const { picture } = useDisplayProfile();
  const update = useUpdateProfile();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  useOnOpen(open, () => setPreview(null));

  const pick = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return showToast("infoToast", "Choose an image file.");
    try {
      setPreview(await toSquareJpeg(file));
    } catch {
      showToast("errorToast", "Cannot read this image.");
    }
  };

  const save = async (value: string | null) => {
    setSaving(true);
    try {
      await update({ customPicture: value });
      showToast("successToast", value ? "Profile picture updated." : "Using your Google picture.");
      onClose();
    } catch (e) {
      showToast("errorToast", (e as Error).message || "Cannot update your picture.");
    } finally {
      setSaving(false);
    }
  };

  const shown = preview ?? picture;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Profile picture"
      footer={
        <div className="flex flex-col gap-2">
          {preview ? (
            <PrimaryButton onClick={() => save(preview)} disabled={saving}>
              {saving ? "Saving..." : "Use this picture"}
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={() => fileRef.current?.click()}>Choose a photo</PrimaryButton>
          )}
          {userData?.customPicture && !preview && (
            <button
              type="button"
              onClick={() => save(null)}
              disabled={saving}
              className="pressable py-2 font-sans-semibold text-sm text-text-primary"
            >
              Use my Google picture
            </button>
          )}
          {preview && (
            <button type="button" onClick={() => fileRef.current?.click()} className="pressable py-2 font-sans-semibold text-sm text-text-primary">
              Choose another
            </button>
          )}
        </div>
      }
    >
      <div className="flex flex-col items-center py-4">
        <div className="size-40 overflow-hidden rounded-full border-4 border-primary bg-primary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown && <img key={shown.slice(-24)} src={shown} alt="" referrerPolicy="no-referrer" className="h-full w-full animate-fade-in object-cover" />}
        </div>
        <p className="mt-3 font-sans-regular text-sm text-text-secondary">{user?.email}</p>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </Sheet>
  );
}

function DeleteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { fetchWithAuth, signOut } = useAuth();
  const [confirm, setConfirm] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  useOnOpen(open, () => setConfirm(""));

  const remove = async () => {
    setBusy(true);
    try {
      const r = await fetchWithAuth(`${BASE_URL}/api/database/user`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      showToast("successToast", "Your account was deleted.");
      signOut();
    } catch {
      showToast("errorToast", "Cannot delete your account. Try again later.");
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Delete account"
      footer={
        <PrimaryButton tone="danger" onClick={remove} disabled={busy || confirm !== "DELETE"}>
          {busy ? "Deleting..." : "Delete my account forever"}
        </PrimaryButton>
      }
    >
      <div className="mb-4 flex items-start gap-3 rounded-2xl border border-accent-1/40 bg-accent-1/10 p-4">
        <SymbolView name="trash.fill" tintColor="#ff5050" size={20} />
        <p className="font-sans-regular text-sm text-text-primary">
          This permanently deletes your workouts, achievements, measurements and weekly plan — on the web and in the iOS
          app. It can&apos;t be undone.
        </p>
      </div>
      <Field label='Type "DELETE" to confirm'>
        <input
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
    </Sheet>
  );
}
