import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  LayoutDashboard,
  MapPin,
  QrCode,
  Share2,
  Users,
} from 'lucide-react';
import { formatINR } from '../../data/seedData';
import type { GymPartner, Subscription } from '../../types/schema';
import { ZeroGuiltLogo } from '../ZeroGuiltLogo';

interface GymPartnerDashboardProps {
  partners: GymPartner[];
  subscriptions: Subscription[];
}

type PartnerTab = 'overview' | 'members' | 'kit';

export const GymPartnerDashboard: React.FC<GymPartnerDashboardProps> = ({
  partners,
  subscriptions,
}) => {
  const [activePartnerId, setActivePartnerId] = useState(partners[0]?.id || 'gym_mmx');
  const [partnerTab, setPartnerTab] = useState<PartnerTab>('overview');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const partner = partners.find((p) => p.id === activePartnerId) || partners[0];
  const referredSubs = subscriptions.filter(
    (s) => s.gym_partner_id === partner.id || s.referral_code_used === partner.partner_code
  );
  const activeCount = referredSubs.filter((s) => s.active).length;
  const monthlyGMV = referredSubs.reduce((sum, s) => sum + s.monthly_value, 0);
  const commissionThisMonth = Math.round(monthlyGMV * partner.commission_rate);
  const inviteUrl = `https://zeroguilt.in/?ref=${partner.partner_code}`;
  const whatsappText = encodeURIComponent(
    `Train hard, skip cooking. Use our gym code ${partner.partner_code} at Zero Guilt Tricity for ₹100 off your Intro Day (4 high-protein Indian meals/day): ${inviteUrl}`
  );
  const whatsappLink = `https://wa.me/?text=${whatsappText}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(inviteUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [inviteUrl]);

  const copyText = (text: string, type: 'code' | 'link') => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    if (type === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `zero-guilt-${partner.partner_code.toLowerCase()}-qr.png`;
    link.click();
  };

  const PARTNER_TABS: { id: PartnerTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview & Payouts', icon: LayoutDashboard },
    { id: 'members', label: 'Referred Members', icon: Users },
    { id: 'kit', label: 'QR & WhatsApp Kit', icon: QrCode },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Partner Location Switcher */}
      <aside className="lg:col-span-3 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="px-2 pt-1">
          <p className="text-xs font-bold text-slate-900">Partner Locations</p>
          <p className="text-[11px] text-slate-500">Select your gym workspace</p>
        </div>
        <div className="space-y-1">
          {partners.map((p) => {
            const active = p.id === partner.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePartnerId(p.id)}
                className={`w-full text-left rounded-xl px-3.5 py-3 transition cursor-pointer ${
                  active ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <p className="text-sm font-bold truncate">{p.gym_name}</p>
                <p className={`text-[11px] font-mono-tabular mt-0.5 ${active ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {p.partner_code} · {p.zone}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Partner Workspace */}
      <div className="lg:col-span-9 space-y-6">
        {/* Gym Header */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              {partner.address} · Operator: {partner.owner_name}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              {partner.gym_name}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-xl bg-slate-100 px-4 py-2 font-mono-tabular text-lg font-bold text-slate-900 tracking-wide">
              {partner.partner_code}
            </div>
            <button
              type="button"
              onClick={() => copyText(partner.partner_code, 'code')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer min-h-[42px]"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCode ? 'Copied' : 'Copy'}
            </button>
          </div>
        </section>

        {/* Separate Operator Tabs */}
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto overflow-x-auto no-scrollbar">
          {PARTNER_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPartnerTab(id)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer min-h-[38px] ${
                partnerTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${partnerTab === id ? 'text-emerald-600' : 'text-slate-500'}`} />
              {label}
            </button>
          ))}
        </div>

        {/* Tab 1: Overview & Payouts */}
        {partnerTab === 'overview' && (
          <div className="space-y-6">
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl bg-slate-200 border border-slate-200 font-mono-tabular">
              <div className="bg-white p-5">
                <p className="font-sans text-xs text-slate-500">Active referred</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{activeCount} plans</p>
                <p className="mt-0.5 font-sans text-[11px] text-slate-500">
                  {referredSubs.reduce((s, x) => s + x.members.length, 0)} members
                </p>
              </div>
              <div className="bg-white p-5">
                <p className="font-sans text-xs text-slate-500">10% commission (Dec)</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(commissionThisMonth)}</p>
                <p className="mt-0.5 font-sans text-[11px] text-slate-500">From {formatINR(monthlyGMV)} GMV</p>
              </div>
              <div className="bg-white p-5">
                <p className="font-sans text-xs text-slate-500">Commission cap</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  Mo {partner.current_cap_month} of {partner.commission_cap_months}
                </p>
                <p className="mt-0.5 font-sans text-[11px] text-amber-700">
                  {partner.current_cap_month >= partner.commission_cap_months ? 'Final eligible month' : 'Active earning window'}
                </p>
              </div>
              <div className="bg-white p-5">
                <p className="font-sans text-xs text-slate-500">Lifetime earned</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(partner.total_earned)}</p>
                <p className="mt-0.5 font-sans text-[11px] text-slate-500 truncate">{partner.upi_id}</p>
              </div>
            </section>

            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900">UPI Payout History</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Month</th>
                      <th className="px-3 py-2.5 font-semibold">UPI Handle</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-5 py-2.5 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {partner.payouts.map((pay) => (
                      <tr key={pay.id}>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {pay.month}
                          {pay.paid_on && (
                            <span className="block text-[11px] font-normal text-slate-400">
                              Paid {pay.paid_on}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-slate-600">{pay.upi_id}</td>
                        <td className="px-3 py-3 font-semibold">
                          <span className={pay.status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}>
                            {pay.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-mono-tabular font-bold text-slate-900">
                          {formatINR(pay.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: Referred Members (Privacy-minimized — no phone/flat exposed) */}
        {partnerTab === 'members' && (
          <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Referred Active Subscribers</h2>
                <p className="text-[11px] text-slate-500">
                  Member phone numbers and flat addresses are masked for privacy compliance.
                </p>
              </div>
              <span className="font-mono-tabular text-xs text-slate-500">{referredSubs.length} plans</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Member</th>
                    <th className="px-3 py-2.5 font-semibold">Plan Tier</th>
                    <th className="px-3 py-2.5 font-semibold">Cap Month</th>
                    <th className="px-5 py-2.5 font-semibold text-right">10% Cut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {referredSubs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                        No referred subscribers yet for {partner.partner_code}.
                      </td>
                    </tr>
                  ) : (
                    referredSubs.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {sub.customer_name}
                          <span className="block text-[11px] font-normal text-slate-500">{sub.zone}</span>
                        </td>
                        <td className="px-3 py-3 text-slate-700 font-mono-tabular">
                          {sub.is_couple ? 'COUPLE' : sub.tier}
                        </td>
                        <td className="px-3 py-3 text-slate-600 font-mono-tabular">
                          {sub.commission_month_index} / {partner.commission_cap_months}
                        </td>
                        <td className="px-5 py-3 text-right font-mono-tabular font-bold text-emerald-700">
                          {formatINR(Math.round(sub.monthly_value * partner.commission_rate))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 3: Reception QR & WhatsApp Kit */}
        {partnerTab === 'kit' && (
          <section className="rounded-2xl bg-slate-900 text-white p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-6 rounded-2xl bg-white p-6 text-slate-900 flex flex-col items-center text-center space-y-3">
              <ZeroGuiltLogo size="sm" subtitle={`Partner · ${partner.gym_name}`} />
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${partner.partner_code}`}
                  className="h-48 w-48 rounded-lg border border-slate-100"
                />
              ) : (
                <div className="h-48 w-48 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                  Generating QR...
                </div>
              )}
              <div>
                <p className="font-mono-tabular text-xl font-bold text-slate-900">{partner.partner_code}</p>
                <p className="text-[11px] text-slate-500">Scan for ₹100 off Intro Day · Tricity</p>
              </div>
            </div>

            <div className="md:col-span-6 space-y-4">
              <div>
                <p className="text-xs text-emerald-400 font-medium">Reception desk toolkit</p>
                <h2 className="font-display text-3xl font-bold mt-0.5">
                  Share &amp; print your member invite card
                </h2>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Print this QR card for your front desk or broadcast your link directly to gym WhatsApp groups. Members get ₹100 off their Intro Day, and your gym earns 10% for up to 3 months.
                </p>
              </div>

              <button
                type="button"
                onClick={downloadQr}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download Reception QR (PNG)
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => copyText(inviteUrl, 'link')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedLink ? 'Link Copied' : 'Copy Invite Link'}
                </button>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Share2 className="h-3.5 w-3.5 text-emerald-400" />
                  Share on WhatsApp
                </a>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
