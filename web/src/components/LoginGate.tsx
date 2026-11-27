"use client";

import React, { useState } from "react";
import { Lock, LogIn, ShieldCheck, AlertCircle, Sparkles } from "lucide-react";

interface LoginGateProps {
  onAuthenticated: () => void;
}

const DEMO_EMAIL = "judge@smartretail.co.th";
const DEMO_PASS = "SmartRetail2025!";

export function LoginGate({ onAuthenticated }: LoginGateProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setTimeout(() => {
      if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASS) {
        onAuthenticated();
      } else {
        setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาใช้บัญชีทดสอบของคณะกรรมการด้านล่าง");
      }
      setLoading(false);
    }, 250);
  };

  const handleQuickFill = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASS);
    setError(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              SmartRetail Thailand • NTR_Project
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              Data Analytics Executive Portal
            </h1>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          ระบบวิเคราะห์พฤติกรรมลูกค้าและประสิทธิภาพยอดขาย (`50,000` ธุรกรรม / `1,000` ลูกค้า)
          กรุณาเข้าสู่ระบบด้วยบัญชีสำหรับคณะกรรมการเพื่อดู Dashboard
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="judge-email" className="block text-sm font-semibold text-slate-800 mb-1">
              อีเมลผู้ใช้งาน (Email)
            </label>
            <input
              id="judge-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="judge@smartretail.co.th"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label htmlFor="judge-password" className="block text-sm font-semibold text-slate-800 mb-1">
              รหัสผ่าน (Password)
            </label>
            <div className="relative">
              <input
                id="judge-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <Lock className="h-4 w-4 text-slate-400 absolute right-3.5 top-3" aria-hidden="true" />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm transition shadow-sm"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {loading ? "กำลังตรวจสอบสิทธิ์..." : "เข้าสู่ระบบ Dashboard"}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
              บัญชีทดสอบสำหรับกรรมการ (Judge Demo)
            </span>
            <button
              type="button"
              onClick={handleQuickFill}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              กรอกอัตโนมัติ 1 คลิก
            </button>
          </div>
          <div className="text-xs text-slate-700 space-y-1 font-mono">
            <div>User: <span className="font-semibold text-slate-900">{DEMO_EMAIL}</span></div>
            <div>Pass: <span className="font-semibold text-slate-900">{DEMO_PASS}</span></div>
          </div>
        </div>
      </div>
    </main>
  );
}
