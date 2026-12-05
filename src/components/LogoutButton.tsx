"use client";

export function LogoutButton({ className, label }: { className?: string; label: string }) {
  return (
    <button
      className={className}
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      {label}
    </button>
  );
}
