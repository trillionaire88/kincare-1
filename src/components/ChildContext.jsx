import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User } from "lucide-react";

export default function ChildContext({ selectedChildId, onChildChange, children: childrenProp }) {
  const [children, setChildren] = useState(childrenProp || []);
  
  useEffect(() => {
    if (childrenProp) {
      setChildren(childrenProp);
      return;
    }
    base44.entities.Child.list("-created_date").then((data) => {
      setChildren(data);
      if (data.length > 0 && !selectedChildId) {
        onChildChange?.(data[0].id);
      }
    });
  }, [childrenProp]);

  if (children.length === 0) return null;

  const selected = children.find((c) => c.id === selectedChildId);

  return (
    <div className="px-4 py-3 border-b border-border bg-card/50">
      <div className="flex items-center gap-3">
        {selected?.photo_url ? (
          <img src={selected.photo_url} className="w-8 h-8 rounded-full object-cover" alt="" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
        )}
        <Select value={selectedChildId || ""} onValueChange={onChildChange}>
          <SelectTrigger className="h-8 w-auto border-none bg-transparent font-semibold text-foreground gap-2">
            <SelectValue placeholder="Select child" />
          </SelectTrigger>
          <SelectContent>
            {children.map((child) => (
              <SelectItem key={child.id} value={child.id}>
                {child.preferred_name || child.first_name} {child.last_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}