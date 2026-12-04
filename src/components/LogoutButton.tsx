"use client";

export function LogoutButton({ className }: { className?: string }) {
  return (
    <button
      className={className}
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      退出登录
    </button>
  );
}
