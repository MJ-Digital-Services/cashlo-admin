'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PincodeLockInfo } from '@/types';

// Shows who holds this lead's pincode right now. A "stuck" lock is an active
// reservation with no payment under review behind it (e.g. 743372 on
// 2026-09-10: a UTR save failed after the lock was taken) — nothing in the
// normal approve/reject flow can end it, so admins get a Release button.
// The backend re-checks everything and refuses confirmed locks and locks
// backed by a payment under review.
export function PincodeLockCard({
  leadId,
  lock,
  canRelease,
  isReleasing,
  onRelease,
}: {
  leadId: string;
  lock: PincodeLockInfo | null;
  canRelease: boolean;
  isReleasing: boolean;
  onRelease: (pincode: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const fmtDate = (d: string) =>
    new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (!lock) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-2">PIN Code Lock</h2>
        <p className="text-sm text-slate-500">No one holds this PIN code — it&apos;s free to book.</p>
      </div>
    );
  }

  const heldByThisLead = lock.holderLeadId === leadId;
  const state = lock.status === 'confirmed'
    ? { label: 'Allotted', cls: 'bg-emerald-100 text-emerald-700' }
    : lock.stuck
      ? { label: 'Stuck', cls: 'bg-red-100 text-red-700' }
      : lock.expired
        ? { label: 'Expired', cls: 'bg-slate-100 text-slate-500' }
        : { label: 'Payment under review', cls: 'bg-amber-100 text-amber-700' };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-slate-900">PIN Code Lock</h2>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${state.cls}`}>
          {state.label}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-y-2 text-sm">
        <dt className="text-slate-500">PIN Code</dt>
        <dd className="text-slate-900">{lock.pincode}</dd>
        <dt className="text-slate-500">Held by</dt>
        <dd className="text-slate-900">
          {heldByThisLead ? (
            'This lead'
          ) : lock.holder ? (
            <Link href={`/leads/${lock.holderLeadId}`} className="text-[#445df0] hover:underline">
              {lock.holder.name}
            </Link>
          ) : (
            <span className="text-red-600">A lead that no longer exists</span>
          )}
          {lock.holder && (
            <span className="block text-xs text-slate-400">status: {lock.holder.status.replace(/_/g, ' ')}</span>
          )}
        </dd>
        <dt className="text-slate-500">Locked at</dt>
        <dd className="text-slate-900">{fmtDate(lock.lockedAt)}</dd>
      </dl>

      {lock.stuck && (
        <div className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700">
          No payment is under review for this lock, so it will never clear by itself — customers see
          &quot;being reserved by someone else&quot; for this PIN code. Release it to make the PIN code
          bookable again.
        </div>
      )}

      {lock.stuck && canRelease && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-xs text-slate-600">Release the lock on PIN {lock.pincode}?</span>
              <button
                onClick={() => setConfirming(false)}
                disabled={isReleasing}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onRelease(lock.pincode);
                  setConfirming(false);
                }}
                disabled={isReleasing}
                className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {isReleasing ? 'Releasing...' : 'Yes, release'}
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Release lock
            </button>
          )}
        </div>
      )}

      {lock.stuck && !canRelease && (
        <p className="mt-3 text-xs text-slate-500">Ask an admin to release this lock.</p>
      )}
    </div>
  );
}
