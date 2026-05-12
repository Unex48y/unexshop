import React from 'react';
import { motion } from 'motion/react';
import { Shield, Lock, Eye } from 'lucide-react';

export function Privacy() {
  return (
    <div className="max-w-4xl mx-auto space-y-16 py-12">
      <div className="space-y-4 border-b-4 border-black pb-8">
        <h1 className="text-7xl font-black uppercase tracking-tighter leading-none">Privacy Protocol</h1>
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-600">Last Sync: May 2024</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="border-2 border-black p-6 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <Shield className="w-8 h-8 mb-4" />
          <h3 className="font-black uppercase text-xs mb-2">Signal Security</h3>
          <p className="text-[10px] uppercase font-bold text-neutral-500">Your data is encrypted using military-grade protocols.</p>
        </div>
        <div className="border-2 border-black p-6 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <Lock className="w-8 h-8 mb-4" />
          <h3 className="font-black uppercase text-xs mb-2">Vault Access</h3>
          <p className="text-[10px] uppercase font-bold text-neutral-500">Only authorized operators can access your dispatch info.</p>
        </div>
        <div className="border-2 border-black p-6 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <Eye className="w-8 h-8 mb-4" />
          <h3 className="font-black uppercase text-xs mb-2">Zero Tracking</h3>
          <p className="text-[10px] uppercase font-bold text-neutral-500">We do not sell your soul or your browsing history.</p>
        </div>
      </div>

      <div className="space-y-12 bg-white border-2 border-black p-12">
        <section className="space-y-4">
          <h2 className="text-2xl font-black uppercase italic">01. Data Acquisition</h2>
          <p className="font-medium text-neutral-600 leading-relaxed">
            We collect the bare minimum required to get the archives to your location: Name, Phone, and Coordinates. Every byte is treated as classified material.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-black uppercase italic">02. Operational Usage</h2>
          <p className="font-medium text-neutral-600 leading-relaxed">
            Your data exists solely for order fulfillment and occasional transmissions regarding new drops. No third-party signal interference allowed.
          </p>
        </section>

        <section className="space-y-4 text-center border-t-2 border-black/10 pt-12">
          <p className="text-[10px] font-black uppercase tracking-widest">End of Protocol</p>
        </section>
      </div>
    </div>
  );
}
