import { LoadingState } from "@/components/common/loading-state";

export default function Loading() {
  return (
    <div className="space-y-6">
      <LoadingState lines={4} className="h-56" />
      <div className="grid gap-4 md:grid-cols-3">
        <LoadingState lines={3} />
        <LoadingState lines={3} />
        <LoadingState lines={3} />
      </div>
    </div>
  );
}
