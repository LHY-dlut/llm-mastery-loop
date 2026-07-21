import React, { FormEvent, ReactNode, useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";

type AuthUser = {
  username: string;
};

type AuthResponse = {
  user?: AuthUser;
  error?: string;
};

export default function AuthGate({ children }: { children: ReactNode }) {
  const requireAuth = import.meta.env.PROD || import.meta.env.VITE_REQUIRE_AUTH === "true";
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(requireAuth);
  const [submitting, setSubmitting] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!requireAuth) return;
    let active = true;
    void fetch("/api/auth/session", { credentials: "same-origin" })
      .then(async (response) => {
        if (response.status === 401) return null;
        const body = await response.json() as AuthResponse;
        if (!response.ok) throw new Error(body.error || "身份验证失败");
        return body.user || null;
      })
      .then((nextUser) => {
        if (active) setUser(nextUser);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : "身份验证失败");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [requireAuth]);

  if (!requireAuth) return <>{children}</>;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const body = await response.json() as AuthResponse;
      if (!response.ok || !body.user) throw new Error(body.error || "登录失败");
      setUser(body.user);
      setPassword("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "登录失败，请检查账号和密码");
    } finally {
      setSubmitting(false);
    }
  };

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    setUser(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-3 text-sm">正在验证访问权限...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-900">
        <section className="w-full max-w-sm rounded-lg border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-black text-white">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">宗师训练系统</h1>
              <p className="text-xs text-slate-500">请输入管理员提供的访问账号</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block text-xs font-bold text-slate-700">
              账号
              <input
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                placeholder="输入访问账号"
              />
            </label>

            <label className="block text-xs font-bold text-slate-700">
              密码
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2.5 pr-10 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-2 rounded p-1 text-slate-400 hover:text-slate-700"
                  title={showPassword ? "隐藏密码" : "显示密码"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {error && <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700">{error}</p>}

            <button
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              登录训练系统
            </button>
          </form>

          <div className="mt-7 flex items-start gap-2 border-t border-slate-100 pt-5 text-[11px] leading-5 text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>密码只在服务端校验，浏览器不会读取服务器密钥。登录状态使用安全 Cookie 保存。</span>
          </div>
        </section>
      </main>
    );
  }

  return (
    <>
      <div className="flex items-center justify-end gap-3 bg-slate-950 px-4 py-1.5 text-[11px] text-slate-300 print:hidden">
        <span className="max-w-[220px] truncate">{user.username}</span>
        <button onClick={() => void signOut()} className="flex items-center gap-1 font-bold text-white hover:text-indigo-300">
          <LogOut className="h-3 w-3" />退出
        </button>
      </div>
      {children}
    </>
  );
}
