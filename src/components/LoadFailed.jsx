import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoadFailed({ onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] px-8 text-center">
      <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
        <AlertTriangle className="w-8 h-8 text-destructive" />
      </div>
      <h2 className="text-xl font-bold text-foreground mb-2 font-merriweather">
        Couldn't load these records
      </h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        There was a problem loading your information. Please check your connection and try again.
      </p>
      <Button onClick={onRetry} variant="default" size="sm">
        Try Again
      </Button>
    </div>
  );
}
