'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { distributorApi } from '@/lib/api';
import { DistributorLead, PincodeLockInfo } from '@/types';
import { useAuthStore } from '@/stores/authStore';
import { LeadTimeline } from '@/components/leads/LeadTimeline';
import { DistributorInfoCard, ConsentsCard, PaymentSummaryCard } from '@/components/leads/LeadInfoCards';
import { PincodeLockCard } from '@/components/leads/PincodeLockCard';

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin');

  const { data: response, isLoading, isError } = useQuery({
    queryKey: ['lead', id],
    queryFn: async () => {
      const res = (await distributorApi.getLead(id)).data;
      return { lead: res.data as DistributorLead, pincodeLock: (res.pincodeLock ?? null) as PincodeLockInfo | null };
    },
    enabled: !!id,
  });
  const data = response?.lead;

  const releaseLockMutation = useMutation({
    mutationFn: (pincode: string) => distributorApi.releasePincodeLock(pincode),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      toast.success(res?.data?.message || 'PIN Code lock released');
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (isLoading) {
    return <div className="p-6 sm:p-8 text-slate-500">Loading lead...</div>;
  }

  if (isError || !data) {
    return <div className="p-6 sm:p-8 text-red-600">Lead not found.</div>;
  }

  return (
    <div className="p-6 sm:p-8">
      <button
        onClick={() => router.back()}
        className="text-sm text-[#445df0] hover:underline mb-4"
      >
        ← Back to Leads
      </button>

      <h1 className="text-2xl font-bold text-slate-900 mb-1">{data.name}</h1>
      <p className="text-slate-500 text-sm mb-6">{data.mobile} · {data.email}</p>

      <div className="mb-6">
        <LeadTimeline lead={data} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <DistributorInfoCard lead={data} />
            <ConsentsCard lead={data} />
            <PaymentSummaryCard lead={data} />
            <PincodeLockCard
              leadId={data._id}
              lock={response?.pincodeLock ?? null}
              canRelease={isAdmin}
              isReleasing={releaseLockMutation.isPending}
              onRelease={(pincode) => releaseLockMutation.mutate(pincode)}
            />
        </div>
    </div>
  );
}