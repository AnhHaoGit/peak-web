"use client";

import Link from "next/link";
import PullToRefreshComponent from "@/components/PullToRefreshComponent";
import { SymbolView } from "@/components/SymbolView";
import { useAuth } from "@/context/auth";

const profileOptions = [
  { symbolName: "medal.fill", title: "Achievements", link: "achievements" },
  { symbolName: "scalemass.fill", title: "Measurements", link: "measurements" },
  { symbolName: "calendar.badge.clock", title: "Edit workout routine", link: "edit-workout-routine" },
];

const informationOptions = [
  { id: 1, symbolName: "textformat", title: "Name" },
  { id: 2, symbolName: "birthday.cake.fill", title: "Birthday" },
  { id: 3, symbolName: "bell.fill", title: "Notifications" },
  { id: 4, symbolName: "person.crop.circle", title: "Profile picture" },
];

const rowClass =
  "flex w-full flex-row items-center justify-between rounded-full border-2 border-primary bg-background/80 px-4 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]";

const RowContent = ({ symbolName, title }: { symbolName: string; title: string }) => (
  <>
    <span className="flex flex-row items-center justify-center gap-3">
      <SymbolView name={symbolName} weight="bold" size={18} />
      <span className="font-sans-semibold text-lg text-text-primary">{title}</span>
    </span>
    <SymbolView name="chevron.right" tintColor="#717171" size={15} />
  </>
);

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  return (
    <PullToRefreshComponent>
      <div className="mt-4 flex w-full flex-col items-center gap-4">
        <div className="flex aspect-square h-28 items-center justify-center rounded-full border-2 border-primary bg-background/80">
          <div className="flex h-[90%] w-[90%] items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-background">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {user?.picture && <img src={user.picture} alt="" referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" />}
          </div>
        </div>
        <h1 className="font-sans-bold text-3xl text-text-primary">{user?.name}</h1>
      </div>

      <div className="mt-8 flex w-full flex-col gap-2">
        {profileOptions.map((o) => (
          <Link key={o.link} href={`/profile/${o.link}`} className={rowClass}>
            <RowContent symbolName={o.symbolName} title={o.title} />
          </Link>
        ))}
      </div>

      <div className="mt-8 flex w-full flex-col gap-2">
        <h2 className="mb-2 font-sans-bold text-lg text-text-secondary">Information</h2>
        {informationOptions.map((o) => (
          <button type="button" key={o.id} className={rowClass}>
            <RowContent symbolName={o.symbolName} title={o.title} />
          </button>
        ))}
      </div>

      <div className="mt-6 w-full">
        <div className="rounded-3xl border-2 border-primary bg-background/80">
          <button
            type="button"
            onClick={signOut}
            className="flex w-full flex-row items-center justify-between border-b border-primary px-4 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <RowContent symbolName="rectangle.portrait.and.arrow.right" title="Sign out" />
          </button>
          {/* TODO (same as iOS app): delete account */}
          <button type="button" className="flex w-full flex-row items-center justify-between px-4 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]">
            <span className="flex flex-row items-center justify-center gap-3">
              <SymbolView name="trash.fill" tintColor="#ff5050" weight="bold" size={18} />
              <span className="font-sans-semibold text-lg text-accent-1">Delete account</span>
            </span>
            <SymbolView name="chevron.right" tintColor="#ff5050" size={15} />
          </button>
        </div>
      </div>
    </PullToRefreshComponent>
  );
}
