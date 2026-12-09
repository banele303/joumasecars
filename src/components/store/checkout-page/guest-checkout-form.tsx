"use client";

import { Country } from "@prisma/client";
import Link from "next/link";
import { Lock, ShieldCheck, Truck } from "lucide-react";

export interface GuestCheckoutValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip_code: string;
  countryId: string;
  website: string; // honeypot
}

interface GuestCheckoutFormProps {
  values: GuestCheckoutValues;
  onChange: (field: keyof GuestCheckoutValues, value: string) => void;
  countries: Country[];
  onRefreshRates: () => void;
  loadingRates: boolean;
  errors?: Partial<Record<keyof GuestCheckoutValues, string>>;
}

const SA_PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
];

export default function GuestCheckoutForm({
  values,
  onChange,
  countries,
  onRefreshRates,
  loadingRates,
  errors = {},
}: GuestCheckoutFormProps) {
  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-slate-100 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
              <Lock className="w-3 h-3" /> Express Guest Checkout
            </span>
          </div>
          <h1 className="text-slate-900 font-bold text-lg sm:text-xl mt-1">
            Contact &amp; Delivery Address
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            No account needed — enter your delivery details and pay securely with PayFast.
          </p>
        </div>
        <Link
          href="/sign-in?redirect_url=/checkout"
          className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
        >
          Already have an account? Sign in
        </Link>
      </div>

      {/* Honeypot field - hidden from humans */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="guest-website">Website</label>
        <input
          id="guest-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => onChange("website", e.target.value)}
        />
      </div>

      {/* Contact Details */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          1. Contact Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              First Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Thabo"
              value={values.firstName}
              onChange={(e) => onChange("firstName", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="given-name"
            />
            {errors.firstName && (
              <p className="text-xs text-red-600 mt-1">{errors.firstName}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Last Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Mokoena"
              value={values.lastName}
              onChange={(e) => onChange("lastName", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="family-name"
            />
            {errors.lastName && (
              <p className="text-xs text-red-600 mt-1">{errors.lastName}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              placeholder="e.g. 072 123 4567"
              value={values.phone}
              onChange={(e) => onChange("phone", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="tel"
            />
            {errors.phone && (
              <p className="text-xs text-red-600 mt-1">{errors.phone}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address (for order receipt &amp; tracking) *
            </label>
            <input
              type="email"
              placeholder="e.g. thabo@gmail.com"
              value={values.email}
              onChange={(e) => onChange("email", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="email"
            />
            {errors.email && (
              <p className="text-xs text-red-600 mt-1">{errors.email}</p>
            )}
          </div>
        </div>
      </div>

      {/* Delivery Address */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Delivery Address
          </h2>
          <button
            type="button"
            onClick={onRefreshRates}
            disabled={loadingRates}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{loadingRates ? "Calculating..." : "Calculate Delivery"}</span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Street Address *
          </label>
          <input
            type="text"
            placeholder="House number and street name"
            value={values.address1}
            onChange={(e) => onChange("address1", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            autoComplete="street-address"
          />
          {errors.address1 && (
            <p className="text-xs text-red-600 mt-1">{errors.address1}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Complex / Unit / Building (optional)
          </label>
          <input
            type="text"
            placeholder="Apartment, suite, complex, etc."
            value={values.address2}
            onChange={(e) => onChange("address2", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              City / Suburb *
            </label>
            <input
              type="text"
              placeholder="e.g. Johannesburg"
              value={values.city}
              onChange={(e) => onChange("city", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="address-level2"
            />
            {errors.city && (
              <p className="text-xs text-red-600 mt-1">{errors.city}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Province *
            </label>
            <input
              type="text"
              list="za-provinces-list"
              placeholder="e.g. Gauteng"
              value={values.state}
              onChange={(e) => onChange("state", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="address-level1"
            />
            <datalist id="za-provinces-list">
              {SA_PROVINCES.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            {errors.state && (
              <p className="text-xs text-red-600 mt-1">{errors.state}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Postal Code *
            </label>
            <input
              type="text"
              placeholder="e.g. 2196"
              value={values.zip_code}
              onChange={(e) => onChange("zip_code", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              autoComplete="postal-code"
            />
            {errors.zip_code && (
              <p className="text-xs text-red-600 mt-1">{errors.zip_code}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Country *
          </label>
          <select
            value={values.countryId}
            onChange={(e) => onChange("countryId", e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-200/70">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          Protected by PayFast 256-bit SSL encryption. We never store your card details.
        </span>
      </div>
    </div>
  );
}
