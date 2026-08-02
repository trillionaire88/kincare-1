import { Link } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

// Shown by the child-scoped screens (Care, Court & Case, Life Story) when the
// carer has not added a child yet.
//
// Without this the screens rendered their full tab strip and "Add" buttons with
// no child selected, so a record could be created against no child at all: it
// saved, then never appeared anywhere, because every list on those screens is
// filtered by child. Pointing at Home first is the honest route.
export default function NoChildYet({ what }) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-16 text-center">
      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
        <UserPlus className="w-7 h-7 text-primary" />
      </div>
      <h2 className="text-lg font-semibold text-foreground font-merriweather">No child added yet</h2>
      <p className="text-sm text-muted-foreground mt-2 max-w-xs">
        {what} belongs to a child, so add the child first. You can do that on the Home screen.
      </p>
      <Button asChild className="mt-5">
        <Link to="/">Go to Home</Link>
      </Button>
    </div>
  );
}
