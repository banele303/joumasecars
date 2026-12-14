import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileCheck2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Wrench,
} from "lucide-react";
import GClassGalleryClient from "./gallery-client";

export const metadata: Metadata = {
  title: "Mercedes-Benz G-Class W463 Professional Body | Unused, Cape Town | R595,000",
  description:
    "Unused, never fitted Mercedes-Benz G-Class W463 (G 350 d Professional) complete white body in Brackenfell, Cape Town. Duty and VAT paid in full. R595,000.",
};

export default function GClassW463ProfessionalBodyPage() {
  const whatsappUrl = `https://wa.me/27790705695?text=${encodeURIComponent(
    "Hi JouMaSeCars, I'm enquiring about the Unused Mercedes-Benz G-Class W463 Professional Body (R595,000) in Brackenfell, Cape Town. I'd like to request the body number / book a viewing."
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Breadcrumb / Banner */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Link href="/" className="hover:text-slate-900">
              Home
            </Link>
            <span>/</span>
            <Link href="/browse" className="hover:text-slate-900">
              Parts &amp; Bodies
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-900">
              G-Class W463 Professional Body
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 border border-emerald-200">
            <FileCheck2 className="h-3.5 w-3.5" />
            SARS Duty &amp; VAT Paid in Full
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:pt-10 space-y-8">
        {/* Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Gallery (7 cols) */}
          <div className="lg:col-span-7">
            <GClassGalleryClient />
          </div>

          {/* Right: Summary & Practical Card (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div>
                <span className="inline-block rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Buyer Listing
                </span>
                <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                  Mercedes-Benz G-Class W463 Professional body
                </h1>
                <p className="mt-1.5 text-sm font-medium text-slate-600">
                  Unused, never fitted. Cape Town.
                </p>
              </div>

              <div className="border-y border-slate-100 py-4 flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Price
                </span>
                <span className="text-3xl font-black text-slate-900">
                  R595,000
                </span>
              </div>

              {/* Practical Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden text-sm">
                <div className="bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white">
                  Practical
                </div>
                <dl className="divide-y divide-slate-200 bg-white">
                  <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                    <dt className="font-semibold text-slate-600">Price</dt>
                    <dd className="col-span-2 font-bold text-slate-900">R595,000</dd>
                  </div>
                  <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                    <dt className="font-semibold text-slate-600">Location</dt>
                    <dd className="col-span-2 text-slate-900 flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-500 shrink-0" />
                      UCP, Brackenfell, Cape Town
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                    <dt className="font-semibold text-slate-600">Viewing</dt>
                    <dd className="col-span-2 text-slate-900 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-500 shrink-0" />
                      By appointment
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                    <dt className="font-semibold text-slate-600">Body number</dt>
                    <dd className="col-span-2 text-slate-700">
                      Being confirmed with the supplier, available on request
                    </dd>
                  </div>
                </dl>
              </div>

              {/* CTAs */}
              <div className="space-y-2.5 pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors"
                >
                  <MessageCircle className="h-4 w-4 fill-white" />
                  <span>Book Viewing / Request Docs on WhatsApp</span>
                </a>
                <Link
                  href="/product/mercedes-benz-g-class-w463-professional-body-unused/w463-g350d-professional-white-body-cape-town"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Order / Reserve Online</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Full Narrative Details from PDF */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            {/* Provenance */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                Provenance &amp; Storage History
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                In December 2022, two 40ft containers landed in Cape Town carrying four
                ex-military Geländewagen and one item the clearing agent listed simply as
                a chassis. The four went on to their owners. The fifth has not moved since.
              </p>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                It is a complete <strong>G 350 d Professional body</strong>. Not a repair
                shell, not a stripped carcass, not something pulled off a wreck. It was
                shipped from a specialist Geländewagen dealer in Thüringen, cleared through
                customs with every cent of duty and VAT paid, and went straight into dry
                storage, where it stayed until this month. It has never been bolted to a
                frame. It has never been driven. There is no mileage to quote because
                there is no mileage.
              </p>
            </section>

            {/* What you're buying */}
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 sm:p-8 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="text-xl font-bold">What you&apos;re buying</h2>
              </div>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                A white W463 Professional body, complete and unused. Glass in, doors hung,
                seats fitted, trim, lights, tailgate, all of it. The photographs tell it
                better than a spec list: this is what a G-Class looks like before it
                becomes a car.
              </p>
            </section>

            {/* What you're NOT buying */}
            <section className="rounded-2xl border border-amber-300 bg-amber-50/60 p-6 sm:p-8 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-amber-900">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <h2 className="text-xl font-bold">
                  What you&apos;re not buying, and please read this part
                </h2>
              </div>
              <p className="text-sm sm:text-base text-amber-950 leading-relaxed">
                <strong>
                  No frame. No VIN. No engine, no gearbox, no axles, no wheels.
                </strong>{" "}
                It is left-hand drive, so anyone registering it for road use will need to
                convert to right-hand drive. You supply the donor chassis, and the
                finished vehicle carries that donor&apos;s VIN and identity.
              </p>
              <p className="text-sm font-bold text-amber-900">
                This is not a car. It is the hardest part of a car to find.
              </p>
            </section>

            {/* Fitment & Why it matters */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-900">
                  <Wrench className="h-5 w-5 text-slate-600" />
                  <h2 className="text-xl font-bold">Fitment</h2>
                </div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  It is an old-shape W463 body, so the donor is an old-shape W463.
                  I&apos;m confirming the exact range with the German supplier and will
                  post it as soon as I have it in writing. I&apos;d rather tell you nothing
                  than tell you wrong. If you know these vehicles better than I do,
                  I&apos;d welcome the conversation.
                </p>
              </div>

              <div className="border-t border-slate-100 pt-5 space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Why it matters</h2>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  Anyone who has rebuilt an old G-Class knows the problem: the drivetrain
                  outlasts the body. You end up with a sound OM642 and a straight frame
                  under a shell eaten through at the sills, the rear arches and the
                  tailgate seam, all the places a Geländewagen quietly dies. A sound
                  old-shape body is the part that doesn&apos;t come up.
                </p>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  Mercedes still sells a new G-Class body shell, but only for the current
                  W463A, the 2018-onward car, and it&apos;s a bare structure: no glass, no
                  doors, no seats. It&apos;s quoted from €23,570 before VAT, lands in South
                  Africa north of R600,000 once duty, VAT and freight are paid, and
                  it&apos;s a pre-order with months of lead time.
                </p>
                <p className="text-sm sm:text-base font-semibold text-slate-900">
                  This one is complete, it&apos;s the old shape, and it&apos;s standing in
                  Brackenfell.
                </p>
              </div>
            </section>
          </div>

          {/* Right Sidebar: The Professional & Paperwork */}
          <div className="lg:col-span-4 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-slate-900">The Professional</h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                The G-Professional was the working G-Class. Fleet spec, built for people
                who needed the Geländewagen to do a job rather than sit outside a
                restaurant. Rare here, and most people in South Africa have never seen
                one in the metal.
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                To be clear about what this isn&apos;t: the 463-unit Professional Limited
                Edition came only in China Blue, and that car&apos;s value lives in its
                VIN and numbered plaque. A body cannot carry that. What&apos;s on offer is
                the body, its condition and its scarcity. Nothing more is claimed.
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-slate-900 text-white p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <h2 className="text-lg font-bold">Paperwork</h2>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                Legally imported, duties and VAT paid in full, SARS import documentation
                available to a serious buyer.
              </p>
              <p className="text-sm font-bold text-emerald-400">
                No grey import, no story.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
